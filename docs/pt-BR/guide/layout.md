---
title: Layout e texto
description: Combine linhas, colunas e camadas do Mavis com dimensões flexíveis, quebra de linha, texto ampliado e direção de leitura explícita.
---

# Layout e texto

Use Row para grupos horizontais, Column para o fluxo vertical e Box para camadas. Os filhos continuam sendo views nativas no NativeScript e elementos HTML na Web. As propriedades compartilhadas descrevem a composição; métricas de fonte e arredondamento de pixels podem variar.

## Dividir a largura disponível

Larguras percentuais usam a **área de conteúdo** do pai imediato, descontando padding horizontal e bordas. Em um Card de largura 300, padding 24 e borda 1, `width="100%"` equivale a 250 e `width="85%"` a 212,5 antes do arredondamento de pixels. Uma Column aninhada usa sua própria área de conteúdo como base para os filhos.

Uma largura explícita, inclusive percentual, mantém seu tamanho com o `align="stretch"` padrão da Column. Omita a largura ou use `width="auto"` para preencher o espaço disponível no eixo horizontal. `align="center"` e `align="end"` posicionam os filhos menores dentro dessa área. Uma largura definida por `style` segue as mesmas regras.

`grow` distribui o espaço restante depois de medir o conteúdo. Por isso, dois filhos com `grow=1` podem ter larguras diferentes. Para dar a mesma largura a cards com padding igual, comece ambos em zero:

```vue
<m-row gap="md" align="stretch">
  <m-card :width="0" :grow="1" padding="md">
    <m-text>Silêncio</m-text>
    <m-text>Um tempo para se concentrar.</m-text>
  </m-card>
  <m-card :width="0" :grow="1" padding="md">
    <m-text>Chuva</m-text>
    <m-text>Uma descrição maior pode quebrar a linha naturalmente.</m-text>
  </m-card>
</m-row>
```

Porcentagens são dimensões iniciais, não uma grade com espaçamento automático. Em uma Row sem quebra de linha, dois filhos com `width="50%"` precisam encolher para acomodar o `gap`. Filhos Mavis usam `shrink=1` por padrão em uma Row. Definir `shrink=0` preserva a largura solicitada e pode causar transbordamento. O Flexbox nativo e o CSS distribuem a redução de itens desiguais de maneiras diferentes; não dependa de uma redução proporcional idêntica.

Use `wrap` quando itens inteiros devem passar para outra linha. A quebra é decidida antes do crescimento; dois itens de 50% mais um gap precisam de duas linhas. Alturas percentuais e crescimento vertical precisam de um pai com altura delimitada. Em uma Column com rolagem, prefira a altura natural. Views do Core dentro de uma Column também preservam a altura natural, a menos que definam `flexShrink`, e um Box sem `height` mede sua camada mais alta.

## Altura dos efeitos em uma coluna com rolagem {#effect-heights}

Em uma `MColumn` no NativeScript, defina `height` em [GradientBackground](../components/gradient-background) e [ParticleField](../components/particle-field). [Confetti](../components/confetti) assume a altura do conteúdo do slot. Cada efeito ocupa seu próprio espaço mesmo quando o pai oferece a altura de toda a pilha. Use o `gap` da coluna para separar os efeitos.

Nas gravações em inglês, o teste nativo aciona **Resize effects** e depois **Restore heights**. O gradiente diminui de 300 para 240 dp, o campo de partículas cresce de 160 para 200 dp e o conteúdo rosa dentro de Confetti diminui de 121 para 81 dp. Os espaços permanecem em 24 dp. O teste mede os limites das views em dispositivos virtuais. Ele não mede o desempenho em celulares físicos.

<div style="display:flex;flex-wrap:wrap;gap:16px">
<figure style="flex:1 1 230px;margin:0;min-width:0;max-width:350px">
<video controls playsinline preload="metadata" aria-label="Altura dos efeitos em uma coluna no iOS" style="width:100%;border-radius:16px" src="/media/effect-heights-ios-en.mp4"></video>
<figcaption>Simulador de iOS 27. A borda superior do gradiente permanece no lugar quando a altura muda.</figcaption>
</figure>
<figure style="flex:1 1 230px;margin:0;min-width:0;max-width:350px">
<video controls playsinline preload="metadata" aria-label="Altura dos efeitos em uma coluna no Android" style="width:100%;border-radius:16px" src="/media/effect-heights-android-en.mp4"></video>
<figcaption>Emulador Android API 34. O campo de partículas e o bloco rosa abaixo dele mudam de altura e voltam às dimensões iniciais.</figcaption>
</figure>
</div>

## Deixar o texto definir a altura

Text quebra linhas por padrão. Os rótulos de Button nativo também quebram linhas e preservam uma altura mínima de toque. No iOS, ambos acompanham o Dynamic Type; no Android, a escala de fonte do sistema. Uma pessoa pode precisar de muito mais espaço que o tema padrão sugere.

Evite alturas fixas em descrições, títulos traduzidos e ações. Use padding e gaps para dar espaço ao conteúdo e uma Screen com rolagem quando ele puder exceder a tela. `wrap=false` mantém o texto em uma linha por escolha; isso não garante que qualquer rótulo caiba.

Box coloca os filhos na mesma célula, desenhando os últimos sobre os anteriores. Coloque uma Column dentro dele quando o conteúdo precisar seguir um fluxo vertical.

## Direção e alinhamento

Os renderizadores atuais aceitam `style.direction` explícito como estilo de plataforma. Isso não é uma propriedade própria de direção do Mavis e não seleciona um idioma:

```vue
<m-row :style="{ direction: 'rtl' }" gap="sm" justify="start">
  <m-text align="right">إعدادات الجلسة</m-text>
  <m-button>حفظ</m-button>
</m-row>
```

Em uma Row RTL, o primeiro filho fica à direita e `justify="start"` começa desse lado. Em uma Column, `justify` continua vertical; `align="start"` acompanha a direção horizontal. `center` continua centralizado. `left` e `right` de Text são alinhamentos físicos; escolha-os explicitamente conforme o conteúdo. Espelhar o visual, por si só, não estabelece uma ordem de leitura acessível completa.

## Verificação

A [tela compartilhada de validação](https://mavis-ui.getcortexlabs.com/playground/#/checks/layout) exercita porcentagens com gaps, crescimento a partir de largura zero, Row/Column/Box aninhados, quebra de linha, irmãos com largura fixa, textos longos e RTL. As verificações comparam os limites reais antes da expansão, com conteúdo longo e depois da contração. Os testes de navegador incluem 320 px, celular, paisagem e tablet, além de texto dobrado. As verificações nativas usam builds instalados em simuladores e incluem fonte ampliada pelo sistema.

Veja [como reproduzir no repositório](https://github.com/getcortexlabs/mavis-ui/blob/main/test/native-layout.md). Veja [Screen](../components/screen#safe-areas-e-teclado) para a responsabilidade sobre safe areas e teclado. Estas verificações não cobrem aparelhos físicos nem uma auditoria de leitores de tela.

## Controles de escolha em linhas estreitas

Use `MRow wrap` quando um cabeçalho ou barra contiver Switch, Checkbox, Radio ou Select, permitindo que controles inteiros passem para a próxima linha. `width` limita o controle completo; `:shrink="0"` preserva sua largura natural conforme as regras do pai. O texto dos controles nativos participa da medida intrínseca, em vez de começar com largura zero.

Na Web, os rótulos preservam palavras inteiras enquanto há espaço. Quando um rótulo curto e seu indicador não cabem na mesma linha, o flex interno pode quebrar; sequências longas sem espaços ainda quebram para evitar overflow. Não aplique `white-space: nowrap` como correção geral. Uma largura explícita menor que uma palavra legível mais o padding ainda pode exigir quebra, especialmente com texto maior ou insets de botões nativos. Dê mais largura ao controle ou permita a quebra no pai. NativeScript usa a medida nativa de texto e não promete quebras idênticas ao CSS.
