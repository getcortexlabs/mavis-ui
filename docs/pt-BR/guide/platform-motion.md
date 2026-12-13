---
title: Imagens, física e movimento de plataforma
description: Superfícies experimentais do Jolt para imagens, partículas, formas, teclado, sheets e navegação.
---

# Imagens, física e movimento de plataforma

Essas integrações são experimentais desde a Mavis RC.12. Este checkout usa o Jolt RC.23 nos renderizadores NativeScript, Web e desktop e nos projetos gerados. Use a mesma versão em todos os pacotes Mavis e recompile os apps nativos ao atualizar. O plugin `@rafaelaugusto/jolt-native` é opcional.

<a href="/playground/#/showcase/prism?lang=pt">Prism</a>, <a href="/playground/#/showcase/glyph?lang=pt">Glyph</a> e <a href="/playground/#/showcase/orbit?lang=pt">Orbit</a> compartilham o source Vue entre Web e NativeScript. <a href="/playground/#/showcase/passage?lang=pt">Passage</a> demonstra integração com o roteador Web.

| API                                               | Web                                                 | iOS                                                      | Android                              |
| ------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------- | ------------------------------------ |
| `particles`, `confetti`                           | Canvas do Jolt                                      | Emissor nativo                                           | Emissor nativo                       |
| `blur`                                            | Filtro CSS                                          | Material nativo                                          | Blur de conteúdo; depende do backend |
| `glass`                                           | Filtro CSS do fundo; fallback sólido                | Fundo opaco                                              | Fundo opaco                          |
| `material="glass"` nas barras e no botão de ações | Filtro de fundo ou superfície sólida                | Liquid Glass no iOS 26+, desfoque nas versões anteriores | Superfície sólida do tema            |
| `shape`                                           | SVG                                                 | Paths nativos                                            | Paths nativos                        |
| `drawing` (lote limitado)                         | Um path SVG por item                                | Uma superfície nativa                                    | Uma superfície nativa                |
| `gradientText` em MText                           | Recorte CSS do texto; texto comum em cores forçadas | Máscara dos glifos                                       | Máscara dos glifos                   |
| `liquid` em MImage                                | Efeito de imagem                                    | Efeito nativo                                            | Sem suporte                          |
| `imageEffect`                                     | Imagem carregada; depende de backend/CORS           | Efeito nativo ou fallback estático                       | Efeito nativo ou fallback estático   |
| `symbolEffect` em MIcon                           | Arte do glifo                                       | SF Symbol via `systemName`                               | Sem suporte; glifo normal preservado |
| `replace` em MIcon                                | Troca Jolt de uma camada decorativa                 | Transição de conteúdo do SF Symbol                       | Troca imediata                       |
| `physicsWorld` da região                          | Física limitada a círculos                          | Física limitada a círculos                               | Física limitada a círculos           |
| `followKeyboard`, `onKeyboard`                    | VirtualKeyboard ou estimativa do viewport           | Teclado nativo                                           | Teclado nativo                       |
| MSheet                                            | Bottom sheet dedicado do Jolt                       | Bottom sheet nativo existente                            | Bottom sheet nativo existente        |
| MDialog `interactive`                             | Modal interativo opcional                           | Modal existente na página                                | Modal existente na página            |
| `useSharedNavigation`, `sharedTag`                | Sobreposição do Jolt entre rotas                    | Sobreposição do Jolt no Frame                            | Sobreposição do Jolt no Frame        |
| `relateMotionGestures`                            | Arbitragem do Jolt                                  | Arbitragem do Jolt                                       | Arbitragem do Jolt                   |

## Recursos da superfície

Use `markRaw(createMotionSurface())` e a prop `motionSurface`. `surface.use(motion => { ... })` controla os recursos criados no setup e nas ações posteriores que usam esse `motion`. Remover, substituir ou desativar a apresentação descarta esses recursos, a menos que a superfície seja [retida](#desenhos-retidos). O Jolt continua responsável pela animação e pelo agendamento de frames.

```ts
const stop = surface.use((motion) => {
  motion.particles({ source: 'top', rate: 24, colors: ['#4262c4', '#b83670'] })
  const paint = motion.blur({ amount: 0, radius: 18 })
  paint.animate(0.7, { type: 'spring', duration: 700 })
})
stop()
```

Decorações expõem `supported` e `dispose()` idempotente. Blur informa seu backend em `snapshot()`; shape permite morph de paths compatíveis e intervalos de traço. A aparência varia por plataforma. Preserve texto e controles essenciais fora das superfícies decorativas.

### Partículas e confete

`particles()` emite dentro da superfície: na Web um canvas 2D limitado ocupa o elemento, é recortado pelo raio, acompanha redimensionamentos no quadro seguinte e nunca recebe toque; no nativo o emissor pertence à camada da própria view. Controles dentro de uma superfície com partículas continuam clicáveis, como o _Fazer um pedido_ do Prism. Sem `duration` a emissão é contínua; com `duration` o emissor para e deixa as partículas vivas terminarem.

`confetti()` é uma explosão finita. A origem é o centro da superfície no momento da chamada; rolar depois não a move. Na Web ela é desenhada numa camada fixa e inerte sobre o viewport, e no iOS e Android sobre a janela, então não é recortada pela superfície. Movimento reduzido suprime a explosão nos três renderizadores. Uma nova explosão libera a anterior e mantém o emissor contínuo da mesma superfície. Guarde sempre o resultado que importa no seu estado, como a linha _Celebrado n×_ do Prism, sem depender da decoração. Nenhum componente emite partículas por padrão; MConfetti, MParticleField e o `celebrate` do FilePicker são opcionais. Na Web as partículas rodam na thread de JavaScript pelo laço de quadros do Jolt, e no nativo no renderizador da plataforma, então taxas altas custam de forma diferente em cada um.

### Vidro

```ts
const stop = pane.use((motion) => {
  const glass = motion.glass({
    amount: 0.85,
    radius: 22,
    tint: 'rgba(24, 20, 48, 0.36)',
    fallbackColor: '#221C3D',
  })
  // Numa ação: glass.animate(0.25, { type: 'spring', duration: 650 })
  console.log(glass.snapshot().backend)
})
```

`glass()` coloca um fundo de vidro atrás do conteúdo da superfície, que continua nítido e interativo. A intensidade vai de 0 a 1 e o raio de 1 a 64; os dois renderizadores rejeitam outros valores do mesmo jeito. Na Web é um filtro CSS do fundo com `tint` translúcido. Com cores forçadas, transparência reduzida ou navegador sem esse filtro, vira um `fallbackColor` sólido, e `snapshot()` informa `backend: 'solid'` com o motivo. No iOS e no Android, o MBox declarado pinta `fallbackColor` opaco atrás dos filhos. O snapshot informa `backend: 'solid'` e `reason: 'unsupported'`. O contêiner Liquid Glass nativo usa sua própria hierarquia. `supports('glass')` indica se a superfície existente consegue filtrar seu fundo. Para suavizar conteúdo, o iOS usa um material do sistema. O Android exige API 31 ou superior e uma view com aceleração de hardware. Consulte `supports('blur')` após a montagem.

O vidro é dono do fundo da superfície. Declare-o num `MBox` sem `backgroundColor`; os dois renderizadores recusam uma superfície que já pinta um fundo, porque o Vue reescreve estilos inline a cada atualização e tomaria o fundo de volta. Um vidro por superfície; blur e vidro usam superfícies separadas. Descarte, substituição, desativação por KeepAlive e navegação restauram o estilo inline anterior. Na Web isto não é o Liquid Glass do UIKit: não há fusão nem refração entre painéis.

### Material das barras e ações {#chrome-material}

Use `material="glass"` em `MAppBar`, `MTabBar` ou `MSpeedDial`. Para aplicar o material aos três, defina `chromeMaterial` no tema. Um componente pode escolher `material="solid"` dentro desse tema.

```ts
const trilhas = defineTheme({ name: 'trilhas', chromeMaterial: 'glass' })
```

No iOS 26 ou posterior, compile o app com o SDK do iOS 26 ou mais recente para incluir os tipos de Liquid Glass. Com esses tipos, as barras usam o material do UIKit. O botão e as ações compartilham um contêiner e se separam quando o menu abre. Nas versões anteriores do iOS, os controles usam o desfoque do sistema. Android, macOS e Windows usam a superfície sólida do tema.

Na Web, navegadores com filtro de fundo mostram a cor do tema translúcida sobre o conteúdo. Aumentar o contraste ou reduzir a transparência restaura uma superfície sólida. No iOS essas duas preferências também têm prioridade sobre o tema. Mantenha a opacidade dos ancestrais em 1 ao animar a tela. A consulta `surface.supports('glass')` continua descrevendo um efeito aplicado a uma caixa existente.

Abra o <a href="/playground/#/showcase/glass?lang=pt">Caderno de trilhas</a> e role as fotografias sob as barras. O botão da lua alterna o tema.

**iOS 26.2 · Liquid Glass**

<video controls playsinline preload="none" aria-label="iOS 26.2 · Liquid Glass" src="/media/chrome-ios26.mp4" style="max-width: 390px; width: 100%; border-radius: 16px"></video>

**iOS 17.5 · desfoque**

<video controls playsinline preload="none" aria-label="iOS 17.5 · desfoque" src="/media/chrome-ios17.mp4" style="max-width: 390px; width: 100%; border-radius: 16px"></video>

**Android · superfície sólida**

<video controls playsinline preload="none" aria-label="Android · superfície sólida" src="/media/chrome-android.mp4" style="max-width: 390px; width: 100%; border-radius: 16px"></video>

## Gravações dos efeitos de superfície

O Prism mantém o botão de pedido ativo durante a emissão, mostra o resultado da celebração, altera o blur e a intensidade do vidro, transforma o contorno e confirma a imagem decodificada após avançar a transição.

**Simulador iPhone 17 Pro, iOS 26.2.** O teste aciona os controles do catálogo. O vidro usa o fundo opaco.

<video controls playsinline preload="none" aria-label="Simulador iPhone 17 Pro, iOS 26.2" style="width:100%;max-width:390px" src="/media/surface-effects-ios-pt.mp4"></video>

**Emulador Android API 36.** O teste aciona os controles do catálogo. O vidro usa o fundo opaco.

<video controls playsinline preload="none" aria-label="Emulador Android API 36" style="width:100%;max-width:390px" src="/media/surface-effects-android-pt.mp4"></video>

**Chromium.** Cliques automatizados de mouse. O vidro usa o filtro CSS do fundo.

<video controls playsinline preload="none" aria-label="Chromium" style="width:100%;max-width:390px" src="/media/surface-effects-web-pt.mp4"></video>

## Glifos: pintura do texto, desenhos e ícones

<a href="/playground/#/showcase/glyph?lang=pt">Glyph</a> junta os três: um título pintado pelas próprias letras, ícones que respondem ao estado e traços que sobrevivem a uma aba em cache.

### Gradiente e brilho no texto

```ts
const stop = title.use((motion) => {
  const paint = motion.gradientText({
    colors: ['#B83670', '#4262C4', '#B8862E'],
    angle: 20,
    sheen: { width: 0.28 },
  })
  paint.play({ type: 'tween', duration: 1300 })
})
```

Declare a superfície em um `MText` com a prop `text` explícita. A pintura usa o próprio texto: na Web, o nó de texto original recortado por um gradiente CSS, então seleção, busca na página e o único nome acessível continuam iguais; no NativeScript, uma máscara dos glifos do próprio label, incluindo linhas quebradas. Texto rico, em slot ou interativo é recusado, como em `animateText`. De duas a oito cores; `play()` passa o brilho uma vez e o gradiente estático fica quando ele termina, é parado ou com movimento reduzido. `supported` é `false` quando o renderizador mantém texto comum, por exemplo com cores forçadas na Web; o texto usa então a cor do tema. Chame `refresh()` depois de uma mudança de fonte ou layout que o renderizador não percebe. Navegadores repintam o recorte do texto por conta própria, e o nativo redesenha a máscara dos glifos, então a borda do brilho pode variar um pouco.

`MAnimatedText` aceita o mesmo objeto na prop opcional `gradient`. A entrada controla as letras enquanto roda; o gradiente assume quando ela termina, passa o brilho uma vez e é liberado antes de uma nova execução, então os dois nunca pintam os mesmos glifos.

### Lotes de desenho

```ts
const stop = sky.use((motion) => {
  const drawing = motion.drawing({
    viewBox: [0, 0, 320, 180],
    styles: { star: { fill: '#F6DBED' }, line: { stroke: '#8E7CC3', strokeWidth: 0.7 } },
    items: [
      { id: 'vega', style: 'star', kind: 'circle', cx: 40, cy: 30, radius: 2 },
      { id: 'lyra', style: 'line', kind: 'path', d: 'M40 30 L90 60' },
    ],
  })
  // Depois, pelo id: drawing.update([{ id: 'vega', style: 'star', kind: 'circle', cx: 44, cy: 31, radius: 2 }])
})
```

Um desenho é geometria decorativa e retida em uma superfície: círculos, retângulos e paths com estilos compartilhados. `update()` troca itens pelo id e mantém a ordem; `set()` troca itens e/ou estilos depois de validar o desenho inteiro. As mudanças são imediatas, não animações amostradas: anime a própria superfície para mover o desenho todo. Um desenho tem no máximo **1.024 itens e 64 estilos**. Acima disso, o Mavis lança um `RangeError` em vez de desenhar só parte dos seus dados; resuma os dados ou divida entre superfícies. No nativo o lote inteiro é uma única view; na Web ainda é um path SVG por item, então não economiza nada no DOM. Os gráficos mantêm o próprio SVG e as views nativas, a interpolação, a seleção e a tabela de dados: nenhuma medição mostrou ainda que um lote seja mais rápido para eles, então ele não é o padrão.

### Desenhos retidos

```ts
const outline = markRaw(createMotionSurface({ lifetime: 'retained' }))
```

Por padrão, os recursos de uma superfície terminam quando a view sai, inclusive para o cache do KeepAlive. Uma superfície `retained` mantém formas, desenhos e pinturas enquanto a view em cache ou a página coberta está fora: eles pausam ao sair, inclusive a animação de uma forma, e continuam quando ela volta. Um recurso que você mesmo pausou continua pausado. Só desmontar, ou trocar a superfície ou a view, os descarta, uma única vez. Um desenho continua desenhado enquanto a view está fora, e as edições feitas nesse tempo valem quando ela volta. O Jolt Web também libera o gradiente de fundo e o gradiente de texto de uma view fora do documento: o Mavis os pinta de novo com os últimos valores quando a view volta (uma animação de gradiente em andamento termina no destino e o brilho do texto não se repete), e um que você pausou continua pausado. Outros valores que uma superfície retida definiu em si mesma na Web, como uma escala, voltam ao repouso; no NativeScript eles se mantêm. O tempo de vida é lido quando o componente monta. Um desenho retido não cria loop de frames.

### Troca de ícone

```vue
<m-icon
  :name="subscribed ? 'bell' : 'bell-off'"
  :systemName="subscribed ? 'bell' : 'bell.slash'"
  replace
  :motionSurface="bell"
  :label="subscribed ? 'Avisos ligados' : 'Avisos desligados'"
/>
```

Com `replace` e uma `motionSurface`, uma mudança de `name` (ou de `systemName` no iOS) toca a troca de símbolo do Jolt em vez de trocar na hora. O nome, o rótulo e o estado continuam seus e mudam imediatamente; a arte sempre termina no nome atual, também depois de mudanças rápidas, cancelamento ou movimento reduzido (que troca na hora). Na Web só uma camada decorativa dentro do ícone é trocada; no iOS roda a transição de conteúdo do SF Symbol; no Android e em ícones de glifo a troca é imediata. Um efeito controla o ícone por vez, então uma troca cancela um bounce ou pulse em andamento; dê ao efeito repetido um ícone próprio. `bounce`, `pulse`, `scale` mantido (até `stop()`) e `variableColor` (uma camada por glifo do Mavis na Web) continuam como antes. Um ícone dentro de um `MButton` pressionado mantém o próprio efeito enquanto o botão mantém a pressão. Alterne `replace` com o ícone montado para mudar a apresentação da próxima troca.

## Imagens e estado do app

Declare `motionSurface` em **MImage** e aguarde a disponibilidade. A referência aponta para a imagem decodificada, depois do carregamento, não para o contêiner de proporção. `imageEffect()` retorna uma promise porque o destino do dissolve precisa carregar primeiro.

```vue
<MImage v-model:src="source" :motionSurface="photo" alt="Estudo da costa" :aspectRatio="4 / 3" />
```

```ts
const operation = await motion.imageEffect('dissolve', { to: nextSource, paused: true })
operation.progress = 0.5
operation.resume()
const committed = await operation.finished
```

A conclusão no sentido normal emite `update:src`; o app precisa aceitar a atualização. Se recusar, a imagem anterior é restaurada e `finished` resolve `false`. Cancelamento, substituição, carregamento antigo e conclusão reversa não confirmam o destino. Efeitos finitos oferecem pausa, retomada, seek, reverse e finish; distortion guiado pelo ponteiro tem capacidades diferentes. Reduced motion ou backend sem suporte pode concluir imediatamente. Destinos Web precisam permitir CORS/CSP. Não há promessa de abortar a decodificação.

Efeitos de pixel são donos da imagem enquanto rodam. Não os use numa imagem com zoom do ImageViewer: o visualizador usa seu próprio elemento de foto, e o Jolt recusa um segundo dono do mesmo alvo. A distorção por toque define `touch-action: none` e captura o ponteiro só enquanto roda; parar, concluir ou descartar restaura o estilo de toque e libera a captura. Prefira `fit="cover"` ou `"contain"` sem transformações extras na própria imagem. Um destino de outra origem precisa de cabeçalhos CORS e de uma CSP `img-src`/`connect-src` que o permita; caso contrário a decodificação falha e o modelo mantém a fonte atual.

Uma mudança no ajuste ou no tamanho medido do MImage Web cancela a animação de pixels em curso. O renderizador nativo mede a imagem novamente após redimensioná-la e cancela ao mudar o modo de ajuste. O aplicativo aceita o pedido de dissolve mais recente. Se uma transição anterior terminar durante a decodificação da próxima imagem, seu playback resolve `false` e o modelo preserva a última imagem aceita.

`liquid()` também exige MImage carregada; Android informa ausência de suporte. MIcon preserva `name` como glifo portátil; `systemName="heart.fill"` seleciona uma imagem de sistema no iOS. `supports('symbol')` consulta a arte disponível naquele momento.

## Teclado e física

`region.onKeyboard(callback)` informa visibilidade, altura, backend e precisão. O visual viewport Web fornece uma estimativa. No nativo, a precisão inicial é `unavailable` até chegar um evento. Use `motion.followKeyboard({ offset: 12 })` em uma superfície dedicada ao compositor, sem outra translação; o escopo remove a assinatura. Um observador dentro de uma view em KeepAlive é liberado enquanto a view está fora e volta a se ligar, uma vez, quando ela retorna, informando o teclado naquele momento. A observação não pausa com a página oculta; ela só deixa de receber eventos.

Um `MScreen` com rolagem e um `MSheet` já mantêm o campo em foco livre do teclado nos dois renderers, então um `MComposer` com `followKeyboard` dentro deles fica parado em vez de se mover duas vezes; use o acompanhamento para um compositor sobreposto a uma tela sem rolagem. `height` é a parte inferior coberta pelo teclado, então pode valer 0 com `visible` verdadeiro, como no teclado flutuante do iPad ou num navegador que redimensionou o viewport de layout. Na Web, `duration` é 0 e o backend é `virtual-keyboard` (exato) ou `visual-viewport` (estimado); um navegador de desktop sem teclado virtual informa `hidden` e 0. Descartar o observador, desmontar sua região ou sair da rota remove os listeners do viewport. No simulador de iPhone, um editor focado no Safari informou 337 px CSS de cobertura inferior. O Chrome com Gboard no emulador Android informou 376 px CSS. Ambos voltaram a 0 ao dispensar o teclado e mantiveram o rascunho. No simulador de iPad Air de 11 polegadas (iOS 26.2), o Safari em paisagem informou 422 px CSS para o teclado acoplado. Com o teclado flutuante de 320 × 225,5 aberto nas duas orientações, a cobertura estimada ficou em 0 e a visibilidade em `hidden`. Após dispensar o teclado e ampliar para 1,68× com dois dedos, a cobertura ficou em 0 e o texto foi preservado. O Chrome também recebeu digitação, Backspace e correção de um teclado USB emulado que o Android identificou como externo. O rascunho manteve o foco, a cobertura ficou em 0 e o viewport visual em 782,48 px CSS. Esses testes usaram aparelhos simulados. <a href="/playground/#/checks/scroll-keyboard">Abra a verificação de rolagem e teclado</a>.

`await region.physicsWorld(bodies, options)` aguarda o layout nativo e rejeita apresentações antigas. Use de 1 a 16 filhos diretos quadrados, com tamanho igual ao diâmetro, cada um com sua superfície, raio e centro. Host e ancestrais devem estar sem transformação; não combine gestos ou animações de transform concorrentes. O controle oferece impulso, reset, pausa/retomada, vínculos, molas, snaps e snapshot. Jolt controla colisões, input, tempo e reduced motion. Substituir um corpo descarta seu mundo.

### Gravações da física no Orbit

O palco mede as esferas antes de instalar o mundo. Se uma esfera trocar de apresentação durante a medição, o pedido antigo termina e libera seus recursos.

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/orbit-motion-ios-pt.mp4"></video>
<figcaption>Simulador iOS 26.2. Pausa, impulso e remontagem do palco com esferas nativas.</figcaption>
</figure>

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/orbit-motion-android-pt.mp4"></video>
<figcaption>Emulador Android. Pausa, impulso e remontagem do palco com esferas nativas.</figcaption>
</figure>

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/orbit-motion-web-pt.mp4"></video>
<figcaption>Chromium. Impulso, pausa, continuação e reinicialização.</figcaption>
</figure>

## Sheet, Dialog e navegação

MSheet Web delega snaps de conteúdo, arraste, scroll interno e posicionamento com teclado ao Jolt. O handle aceita teclado. Mavis mantém foco, rótulos e estado controlado. O fechamento programático de um sheet Web não dispensável é imediato porque o Jolt ignora `dismiss()` com dismissal desabilitado.

A prop opcional `interactive` de MDialog usa a apresentação Web do Jolt e um gesto para baixo no título. Fechamento respeita `dismissible`, loading e a decisão do app, com o novo motivo `swipe`. NativeScript mantém o modal acessível existente na página; essa prop não cria um modal UIKit/Core.

O gesto do Dialog interativo pede o fechamento uma única vez: um arraste curto volta a ficar aberto sem atualizar o modelo, e um gesto recusado (o app mantém `open`) assenta de volta com o foco ainda preso no diálogo. Um diálogo bloqueado ou carregando ignora o gesto. Um `dialog.close()` externo chega como `escape`, e guardar a página em KeepAlive fecha o diálogo com `navigation` e devolve o scroll da página. Um formulário com `method="dialog"` segue o mesmo pedido de fechamento. Se o app recusar o pedido ou bloquear o fechamento, o MDialog recupera a camada modal, o foco e os gestos. No NativeScript, o Jolt arrasta pelo título o painel que fica na página. [Veja as gravações nativas e do navegador](../components/dialog#interaction-recordings).

### Navegação compartilhada entre rotas

Dê à imagem das duas telas o mesmo `sharedTag` num MBox e navegue por `useSharedNavigation()`. O mesmo código da tela compartilhada roda na Web e no NativeScript. <a href="/playground/#/showcase/voyage?lang=pt">Voyage</a> leva o cartão do destino até a página de detalhe e de volta.

```vue
<MBox :sharedTag="`viagem-${viagem.id}`" :height="132" radius="lg" :backgroundColor="viagem.ceu" />
```

```ts
const shared = useSharedNavigation()
const voo = shared.navigate({
  tag: `viagem-${viagem.id}`,
  // Passe as opções para o roteador do NativeScript; o Vue Router as ignora.
  navigate: (options) => router.push(`/viagens/${viagem.id}`, options),
})
const { status, navigated, committed } = await voo.finished
```

- A rota roda exatamente uma vez. `navigated` diz que ela rodou; `committed` diz que ela terminou sem rejeitar, sem devolver `false` e sem falha do roteador antes do resultado. Um voo cancelado espera a rota que já estava rodando; cancelar nunca desfaz a navegação.
- Um segundo pedido durante o voo termina como `unavailable` / `busy` sem chamar a rota. Uma rota rejeitada dá `failed` / `navigation-error`; uma rota que não termina dentro de `navigationTimeout` (3000 ms por padrão, `createMavis({ sharedNavigation })`) dá `navigation-timeout` e não conta como concluída.
- Quando o voo não pode começar (SSR, sem Frame nativo, origem ausente, movimento reduzido), a rota roda assim mesmo e o destino aparece inteiro; o resultado diz `unavailable` e o motivo.
- Web: um runtime do Jolt por aplicação leva uma cópia estática por cima das duas rotas, então a página de origem pode sair durante a rota; o body do documento contém as duas telas. NativeScript: um controlador do Jolt por Frame, com `sharedTransitionTag` em cada página; use uma tag por página. Não coloque `sharedTag` num MBox que também tem `motionSurface`; envolva o que anima.
- Mídia ao vivo, campos de formulário e SVG viram cópias estáticas. Os botões de histórico do navegador e o voltar do sistema não fazem parte do voo; só rotas iniciadas por `navigate()` voam. O retorno por arraste da borda do Passage (`interactiveNavigation(scope, …)` via `useMavisWebMotion`) continua sendo uma receita só da Web.

### Retorno interativo no Voyage

O Voyage declara uma região de movimento na imagem do detalhe. A mesma chave do cartão identifica um `MBox :sharedTag` em cada rota. Um arraste curto devolve a imagem à posição inicial. Um arraste mais longo pede o retorno ao cartão daquela chave. O botão Voltar oferece a mesma ação e aceita ativação pelo teclado. Na Web, cliques com modificadores no cartão preservam o comportamento do navegador.

```ts
const entry = shared.entry({
  tag: item.tag,
  region: pictureRegion,
  axis: 'y',
  canBegin: () => !editorBusy.value,
  back: ({ signal, ...transition }) => (signal.aborted ? false : router.back(transition)),
  realize: ({ key, signal }) => collection.showItem(key, { signal }),
})
await entry.open(({ signal, ...transition }) =>
  signal.aborted ? false : router.push(item.href, transition),
)
```

Use uma região dedicada, sem campos editáveis. Com `axis: 'x'`, o navegador responde a partir da borda inicial. Com `'y'`, ele acompanha a imagem. No NativeScript, o Jolt trata o retorno de sistema quando disponível e usa a imagem declarada para o retorno vertical. No Android, o progresso do gesto preditivo depende da versão do sistema e do host. O roteador continua responsável pelo histórico do navegador.

A aplicação confirma a rota. Uma guarda pode devolver `false` ou rejeitar a Promise para manter o detalhe utilizável. Encaminhe a transição ao roteador nativo. Respeite o sinal de cancelamento nas guardas assíncronas e ao localizar itens por chave. Em uma lista virtualizada, exiba o item atual antes de localizar sua superfície. Quando o item foi removido, a rota ainda pode voltar à coleção. Use `entry.cancel()` para interromper o trabalho e `dispose()` quando substituir o dono da rota. Editores, reprodutores de mídia e SVG interativos precisam de uma superfície adequada para a cópia visual.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-return-ios-pt.mp4"></video>

Simulador de iPhone. O arraste curto mantém o detalhe aberto, e o mais longo volta aos destinos.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-return-android-pt.mp4"></video>

Emulador Android. A imagem recebe o primeiro arraste e o gesto mais longo reabre a coleção.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-return-web-pt.mp4"></video>

Chromium. O teclado abre o cartão. Ao arrastar a imagem, o primeiro gesto cancela e o segundo confirma o retorno.

### Relações entre gestos

`relateMotionGestures()` declara, antes do toque começar, como dois `surface.drag()` vivos dividem o mesmo toque: `waitFor` (este arraste só começa se o outro falhar), `block` (este arraste interrompe o outro) ou `simultaneous`. O Jolt decide; a relação termina com qualquer um dos arrastes ou com a apresentação dele, e uma tela remontada relaciona os novos arrastes de novo. <a href="/playground/#/checks/gesture-relations?lang=pt">Dois gestos, um toque</a> mostra a espera aninhada nos dois sentidos.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-photo-ios-pt.mp4"></video>

Simulador de iPhone. Dois contatos ampliam a foto enquanto a folha permanece na mesma altura. Trocar a foto recupera o enquadramento inicial.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-photo-android-pt.mp4"></video>

Emulador Android. Dois contatos ampliam a foto enquanto a folha permanece na mesma altura. Trocar a foto recupera o enquadramento inicial.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-photo-web-pt.mp4"></video>

Chromium. Dois contatos ampliam a foto enquanto a folha permanece na mesma altura. Trocar a foto recupera o enquadramento inicial.

```ts
const bandeja = bandejaMotion.drag({ axis: 'x', snap: { x: [0] } })
const cartao = cartaoMotion.drag({ axis: 'x', snap: { x: [0] } })
const relacao = relateMotionGestures([{ gesture: bandeja, other: cartao, relation: 'waitFor' }])
```

Os componentes entram nas relações por meio de vagas de gesto. `createMotionGesture()` devolve uma vaga; passe-a para a prop `gesture` do MSheet (o arraste da folha), do MImage com `zoom` acima de 1 (o arraste e a pinça da foto), do MCarousel (o deslizar), do MSwipeActions (o deslizar) ou do MSortableList (o toque longo). O componente ocupa a vaga com o próprio reconhecedor do Jolt enquanto está montado e a esvazia quando o reconhecedor some. Uma relação entre vagas se conecta quando as duas estão ocupadas e se reconecta sozinha quando um componente troca de reconhecedor: uma folha reaberta, uma foto nova, o próximo slide, uma tela remontada. Um reconhecedor antigo nunca esvazia o substituto, e uma relação pedida no meio de um toque espera esse toque terminar. `kind` e `otherKind` escolhem um reconhecedor de um componente que tem vários. `relation.connected` diz se o renderizador está com ela agora. Descarte a relação junto com a tela que a declarou.

```ts
const folha = createMotionGesture()
const foto = createMotionGesture()
const relacao = relateMotionGestures([
  // No menor tamanho o arraste da foto falha, então arrastar para baixo move a folha.
  { gesture: folha, other: foto, relation: 'waitFor', otherKind: 'pan' },
  // A pinça sempre vence a folha.
  { gesture: foto, kind: 'pinch', other: folha, relation: 'block' },
])
```

```vue
<MSheet v-model:open="aberta" title="Acima das nuvens" :gesture="folha">
  <MImage :src="imagem" alt="Uma serra acima das nuvens" :zoom="3" :gesture="foto" />
</MSheet>
```

Um MImage com zoom é dono da transformação da foto: `motionSurface` e a animação de revelação saem de cena enquanto `zoom` passa de 1, e passar `zoom` e `motionSurface` juntos dá erro. A mesma página mostra um carrossel de viagens e uma lista cujas linhas deslizam dentro de um SortableList, com o toque longo declarado para bloquear (`block`) o deslizar da linha.

Os limites do Jolt continuam valendo:

- O arraste recusa um ancestral transformado, então um arraste aninhado não pode se mover enquanto o contêiner está deslocado (use `waitFor`, não `simultaneous`, em arrastes aninhados).
- Na Web um arraste só começa num botão ou link dentro do elemento arrastado quando o arraste passa `fromPress: true`. O MCarousel passa, então um slide que é um MCard interativo desliza a partir de qualquer ponto dele; quando o ponteiro passa da folga de movimento, o toque é cancelado e o clique não é entregue. O NativeScript já aceita esses toques.
- Voltar do sistema e o voltar preditivo não são pontas de relação; o Mavis continua cuidando da rota.

## Gravidade, sensores e galeria Web

Gravidade, resposta tátil e sensores são experimentais. <a href="/playground/#/showcase/field?lang=pt">Field</a> mostra os três numa tela compartilhada na Web, no iOS e no Android, e <a href="/playground/#/showcase/gallery?lang=pt">Gallery</a> mostra as receitas de galeria exclusivas da Web.

### Gravidade

`motion.animate({ y: 196 }, { type: 'gravity', acceleration: 1800, restitution: 0.55 })` usa o compilador finito do Jolt na Web e no nativo, sem loop de física do Mavis. A gravidade aceita x/y numa superfície, ou um valor numérico por `animateValue`, com um ponto de chegada; Field move a bola com `y` e a sombra com um valor ligado a `scale` e `opacity`, então as duas pousam juntas. A física determina a duração: duration, ease, bounce, opacity/scale e quadros com vários trechos são rejeitados antes de interromper qualquer movimento. `velocity` com sinal lança; sem ela, a velocidade atual é herdada, então mudar a rota no ar mantém a velocidade. Pause, resume, `progress`, stop, movimento reduzido, o feedback de pressão do mesmo componente e o descarte da apresentação (recriar, KeepAlive, troca de rota) continuam valendo. Shared layout permanece spring/tween.

### Resposta tátil

A resposta tátil é opcional e silenciosa por padrão. Uma animação finita pode levar um toque, `haptic: 'light'` ou `{ style: 'medium', times: [0.5, 1] }`, que segue o relógio do Jolt: uma animação parada, substituída ou com seek não repete um toque antigo. Para um toque fora de uma animação, chame `motion.haptic('light' | 'medium' | 'heavy')` na ação que deve ser sentida, normalmente o `click` de uma pressão aceita, assim uma pressão desabilitada, em loading ou cancelada fica em silêncio. O retorno é `{ backend, status }`:

| backend         | Onde                                                                    |
| --------------- | ----------------------------------------------------------------------- |
| `native-impact` | Gerador de impacto do iOS, feedback tátil da view no Android            |
| `vibration`     | `navigator.vibrate` da Web, uma dica curta de duração (10, 20 ou 30 ms) |
| `none`          | Nenhuma API tátil                                                       |

`status` é `requested` (aceito, nunca prova de vibração física, e a duração na Web não equivale a uma intensidade nativa), `disabled` (movimento reduzido), `blocked` (página ou app inativo, sem ativação do usuário ainda, ou recusado pela plataforma) ou `unavailable`. As configurações do sistema ainda podem silenciar um toque aceito. `requestMavisWebHaptic(region, style)` continua disponível para código só da Web.

### Sensores

```ts
const rotation = motion.sensor('rotation')
const gravity = motion.sensor('gravity', { coordinates: 'interface' })
motion.bind({
  rotate: rotation.z.to([-Math.PI, Math.PI], [-180, 180]),
  x: gravity.x.to([-9.81, 9.81], [-56, 56]),
})
// Dentro de clique/toque do usuário, antes de qualquer await:
void rotation.requestPermission()
void gravity.requestPermission()
```

| Tipo                 | Unidade | Valores                                                                    |
| -------------------- | ------- | -------------------------------------------------------------------------- |
| `rotation`           | rad     | Ângulos relativos x/y/z e quaternion Hamilton (`xyzw`); `recenter()`       |
| `gravity`            | m/s²    | Gravidade para baixo; um celular deitado com a tela para cima lê z ≈ −9,81 |
| `acceleration`       | m/s²    | Aceleração própria; o mesmo celular lê z ≈ +9,81                           |
| `linearAcceleration` | m/s²    | Aceleração sem a gravidade                                                 |
| `gyroscope`          | rad/s   | Velocidade angular                                                         |
| `magneticField`      | µT      | Vetor do campo, não um rumo de bússola                                     |

`sensor.unit` e `snapshot().unit` informam a unidade. Cada sensor só começa enquanto algo estiver ligado a ele, e o Jolt compartilha uma aquisição entre os tipos; o Mavis não adiciona polling nem estado do app a cada leitura. `coordinates: 'interface'` (padrão) acompanha a rotação da tela, `'device'` mantém os eixos do aparelho. Na Web, a gravidade precisa da aceleração linear e da total vindas do navegador e nunca é derivada só da total, e `magneticField` informa indisponível, deixando seus bindings no valor estático. A permissão nativa retorna `not-required`, o que não afirma que o hardware existe. A Web exige contexto seguro e só pede permissão na ação explícita. `available` só vira true depois de uma leitura válida, nunca porque a API existe.

`sensor.replay(samples, { manual })` toca de 2 a 10000 amostras explicitamente sintéticas (quaternions para rotação, vetores xyz para os outros, `orientation` opcional) apenas nesse sensor; os outros mantêm a entrada do aparelho. Enquanto toca, `status` é `replaying`, e `snapshot().sampleSource` continua `replay` para os valores retidos, então uma reprodução nunca é informada como leitura do aparelho e nunca concede permissão. `manual: true` espera `advanceTo(ms)`, e `pause`/`play`/`stop` funcionam nos dois renderizadores; uma reprodução automática segue o relógio da plataforma. _Tocar uma inclinação de exemplo_ em Field usa uma reprodução automática para explorar a cena sem sensores.

Por padrão, os sensores pausam com movimento reduzido (`reducedMotion: 'continue'` os mantém). Segundo plano, pause/resume, troca de ref, KeepAlive, troca de rota e uma resposta de permissão que chega depois do descarte liberam ou ignoram exatamente o que aquela apresentação possuía. Um emulador, um evento injetado ou uma reprodução não comprovam dados físicos de sensor; a entrega real do navegador num aparelho físico ainda está sendo validada no Jolt em [#385](https://github.com/rafaelaugustos/jolt/issues/385).

Telas compartilhadas usam `motion.glass()` (acima). Gallery usa o `glass(scope, …)` exclusivo da Web via `useMavisWebMotion`, com fallback sólido em forced colors, transparência reduzida ou falta de suporte. Controles filhos continuam interativos. É filtro CSS do fundo, não Liquid Glass nativo. `sharedNavigationEntry()` e `resolveListTarget()` reencontram a miniatura pela chave após paginação/reordenação; exclusão devolve foco ao título da coleção. Zoom/dispensa usam `zoomable()` do Jolt. Callbacks verificam abort antes de navegar; o app possui o histórico. Passage também usa `interactiveNavigation()` para retorno pela borda ou botão. As receitas Web não adicionam adapter nativo de Frame nem componente de vidro.

## Comparação de gráficos de barras na Web

Comparamos o SVG de produção de `MChart` com uma camada decorativa de barras que usa `surface.drawing()`. Os dois exemplos usam `chartGeometry`, largura de 600 px, altura de 200 px, dados idênticos e atualizações completas. Executamos seis aquecimentos e 30 atualizações medidas para 14, 128 e 576 barras por navegador. A tabela mostra o caso de 576 barras.

| Navegador | Descendentes do SVG / lote | Tempo mediano por atualização, SVG / lote |
| --------- | -------------------------- | ----------------------------------------- |
| Chromium  | 678 / 584                  | 3.5 / 6.8 ms                              |
| Firefox   | 678 / 584                  | 5 / 124 ms                                |
| WebKit    | 678 / 584                  | 5 / 13 ms                                 |

O tempo inclui geração dos dados e envio das alterações até o próximo ciclo do Vue. A contagem abrange a árvore do gráfico, inclusive os alvos de interação do SVG. O lote é decorativo. As três execuções com 576 barras favoreceram o SVG em tempo de atualização. A comparação de Android físico continua pendente. O gráfico mantém o SVG na Web e a implementação nativa atual. O comando `node test/performance/drawing-bars/run.mjs` grava todos os resultados, incluindo intervalos entre callbacks de animação.

Na mesma carga de 576 barras, o gráfico nativo continha 582 descendentes e o lote decorativo continha um. No simulador iOS 26.2, o tempo mediano de atualização foi 19,520 ms no gráfico e 10,509 ms no lote. No emulador Android 16 foi 56,137 e 46,789 ms, respectivamente. A compilação era de desenvolvimento. Os intervalos entre callbacks de animação foram registrados separadamente. A execução não mediu utilização de CPU, alocações ou quadros apresentados pela GPU. Compile o catálogo com `--env.chartBarsCheck` e use `node scripts/check-native-chart-bars.mjs <ios|android> <device>` para repetir.
