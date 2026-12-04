---
title: Popover
---

# Popover

::: info Alpha.10
Disponível no Mavis alpha.11 para Vue Web e NativeScript. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="popover" :height="800" />

```vue
<MPopover v-model:open="open" label="Filters" triggerLabel="Filters">…</MPopover>
```

| Propriedade            | Tipo                                              | Padrão         | Descrição                                               |
| ---------------------- | ------------------------------------------------- | -------------- | ------------------------------------------------------- |
| `open / v-model:open`  | `boolean`                                         | `false`        | Visibilidade controlada pelo app.                       |
| `label / triggerLabel` | `string`                                          | `required`     | Nome do painel e texto do acionador.                    |
| `placement`            | `bottom-start / bottom-end / top-start / top-end` | `bottom-start` | Alinhamento preferido; inverte e limita à área visível. |
| `width`                | `number`                                          | `280`          | Largura preferida em px/DIP.                            |
| `padding`              | `token / number`                                  | `md`           | Espaçamento interno.                                    |
| `disabled`             | `boolean`                                         | `false`        | Bloqueia abertura e solicita fechamento.                |

Superfície ancorada para filtros e formulários pequenos. O componente cuida do acionador, posicionamento e retorno de foco. O slot padrão recebe `close()`. `update:open` solicita a mudança de visibilidade; `close(reason)` informa acionador, toque externo, Escape, voltar do Android, seleção ou programa. `opened` ocorre depois da apresentação. Na Web acompanha tamanho, rolagem, viewport e RTL; no nativo fecha ao rolar um ancestral. Escape/toque externo fecham; voltar do Android participa do adaptador de navegação instalado. No nativo exige um ancestral `MScreen`. O painel respeita a área segura; para fluxos longos use Sheet. Na Web é não modal, e Tab pode sair do painel; no nativo a camada delimita a navegação de acessibilidade. No SSR a apresentação aguarda montagem no cliente. Tema e injeções continuam sendo os da declaração.

O painel do botão padrão permanece aberto quando o NativeScript informa a mesma posição de rolagem outra vez. Rolar a tela que contém o botão fecha o painel.

## Movimento

O painel nasce do acionador com a mola do tema: o ponto de origem fica onde o acionador encontra o painel, então um painel abaixo se abre para baixo e um que inverteu para cima se abre para cima. Ao fechar, ele encolhe de volta na direção do acionador. O posicionamento usa o tamanho de layout do painel, então a entrada não muda onde ele assenta. Um tema sem escala de toque só esmaece, e com movimento reduzido fica o esmaecimento sem o crescimento.

<<< @/../examples/catalog/shared/demos/PopoverDemo.vue

O slot opcional `anchor` troca o acionador interno por conteúdo da aplicação. Controle `open` na aplicação. O conteúdo permanece montado; no Web, o foco retorna ao primeiro descendente focável quando apropriado. No nativo, âncoras personalizadas acompanham a rolagem dos ancestrais, permitindo que `MTourTarget` revele uma seção sem fechar o guia.

## Desktop

O MPopover abre dentro da janela ao lado do gatilho ou da âncora, igual no Mac e no Windows, sem sair da janela; Escape e um clique fora o fecham, e o teclado volta para o gatilho. Veja [Componentes de desktop](../guide/desktop-components#mpopover).
