---
title: CollapsibleHeader
---

# CollapsibleHeader

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="collapsible-header" :height="1000" />

```vue
<MCollapsibleHeader title="Field notes" :image="cover" :height="540">
  <MColumn padding="lg"><Stories /></MColumn>
</MCollapsibleHeader>
```

| Prop                                        | Type             | Default                       | Contract                                                               |
| ------------------------------------------- | ---------------- | ----------------------------- | ---------------------------------------------------------------------- |
| `title / subtitle / image`                  | string           | —                             | Título, texto de apoio e imagem decorativa opcional.                   |
| `height / expandedHeight / collapsedHeight` | number           | 540 / 240 / 64                | Altura finita; expanded deve superar collapsed, que deve ser positivo. |
| `parallax / sectionHeight`                  | number           | 0.35 / 0                      | Fração de parallax entre 0 e 1 e altura da seção fixa.                 |
| `back / backLabel / topLabel`               | boolean / string | false / Go back / Back to top | Ação de retorno opcional e controles traduzíveis.                      |

Cabeçalho com imagem e duas apresentações do título. O conteúdo rola em uma região com altura definida; o componente não cria uma Page nativa. Use dentro de MScreen, evitando dar a esta região e ao pai a mesma responsabilidade de rolagem. Jolt controla colapso, parallax e limpeza. Slots: default, artwork, leading, actions e section. Ao usar section, defina sectionHeight com a altura da composição. O evento back pertence à aplicação; o botão de topo retorna esta região ao início.

Passe chaves de texto estáveis em `itemKeys` e renderize cada linha no slot `#item="{ itemKey, index }"`. Para inserir no início, use `preserveAnchor(change)` na referência do componente. Durante uma atualização, `context.commit(change)` já preserva a linha visível. Ao trocar de feed, mude `sourceKey` para cancelar a requisição anterior e voltar ao topo.

Linhas adicionadas depois da primeira renderização chegam em sequência enquanto a linha visível mantém o lugar; com movimento reduzido, a entrada é omitida. O botão Voltar ao topo fica esmaecido com o cabeçalho expandido e ganha força total à medida que ele recolhe, acompanhando a rolagem só com opacidade.

Com movimento reduzido, a estrutura continua funcionando: o cabeçalho, a troca de título e a seção fixa seguem a rolagem, porque indicam onde está o conteúdo, enquanto o parallax da imagem e a chegada das linhas assentam. Na Web o cabeçalho segue a configuração efetiva da região em volta, então uma região do app configurada com `configureMavisWebMotion(region, { reducedMotion: 'always' })` assenta o parallax mesmo quando o sistema permite movimento, e `'never'` o mantém. Todas as ligações do cabeçalho (colapso, seção fixa, Voltar ao topo) leem a mesma fonte de rolagem; redimensionar o cabeçalho ou trocar `sourceKey` refaz as ligações sem acrescentar observadores. Na demonstração, a troca de roteiro muda `sourceKey`: o feed que sai volta ao topo, encerra sua transação de âncora, e o novo feed liga o cabeçalho de novo.

<<< @/../examples/catalog/shared/demos/CollapsibleHeaderDemo.vue

## Desktop

Nos hosts de desktop, o cabeçalho, a troca de título e a seção fixa acompanham a rolagem do conteúdo como nos outros hosts, e o parallax da imagem assenta quando o sistema reduz o movimento. Voltar ao topo e `scrollToTop` movem a view de rolagem nativa. Veja [Componentes de desktop](../guide/desktop-components#mcollapsibleheader).
