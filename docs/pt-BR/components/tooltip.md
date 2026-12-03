---
title: Tooltip
---

# Tooltip

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="tooltip" :height="1000" />

```vue
<MTooltip triggerLabel="About this metric" text="Active members in the last seven days." />
```

| Prop                  | Type                       | Default      | Description                                                               |
| --------------------- | -------------------------- | ------------ | ------------------------------------------------------------------------- |
| `text / triggerLabel` | `string`                   | required     | Texto simples de ajuda e nome acessível explícito do botão de informação. |
| `icon / variant`      | `IconName / ButtonVariant` | info / ghost | Aparência do acionador próprio do componente.                             |
| `placement`           | `PopoverPlacement`         | top-start    | top-start, top-end, bottom-start ou bottom-end; ajusta à área disponível. |
| `delay / disabled`    | `number / boolean`         | 350 / false  | Atraso de hover Web em milissegundos. Foco e toque não aguardam.          |

Na Web, abre por foco, hover ou clique, permite mover o cursor sobre a ajuda e fecha com Escape sem mover foco. O conteúdo não é interativo. No nativo, um acionador rotulado abre MPopover com retorno do sistema, sem exigir toque longo. O componente possui seu próprio acionador. Instruções essenciais devem continuar visíveis no formulário.

## Movimento

Depois do atraso de hover, a ajuda salta do acionador com uma mola pequena e encolhe de volta para ele ao fechar. Na Web ela se inclina até quatro pixels para o lado do ponteiro enquanto ele passa pelo acionador. A inclinação acompanha a borda do acionador, então a ajuda nunca cobre o controle, e ela nunca recebe foco. O toque não inclina, e com movimento reduzido a ajuda fica parada. No NativeScript vale o crescimento do Popover a partir do acionador.

<<< @/../examples/catalog/shared/demos/TooltipDemo.vue

## Desktop

No Mac e no Windows a ajuda abre depois de `delay` com o ponteiro sobre o botão, na hora quando o botão recebe o teclado ou é clicado, e Escape a fecha. Ela nunca recebe o teclado. Veja [Componentes de desktop](../guide/desktop-components#mtooltip).
