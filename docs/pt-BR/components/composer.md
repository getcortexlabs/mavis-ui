---
title: Composer
---

# Composer

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="composer" :height="1000" />

```vue
<MComposer
  v-model="draft"
  v-model:attachments="attachments"
  label="Your message"
  @attach="chooseFiles"
  @submit="send"
/>
```

| Prop                                                                | Type                          | Default                 | Contract                                                  |
| ------------------------------------------------------------------- | ----------------------------- | ----------------------- | --------------------------------------------------------- |
| `modelValue / attachments`                                          | string / ComposerAttachment[] | empty / []              | Rascunho e anexos controlados com ids únicos e nomes.     |
| `label / placeholder / error`                                       | string                        | —                       | Nome, placeholder e mensagem de validação.                |
| `rows / maxLength`                                                  | number                        | 2 / unlimited           | Linhas iniciais e limite opcional.                        |
| `counter / counterLabel`                                            | boolean / string              | false / characters left | Contagem opcional dos caracteres restantes até maxLength. |
| `loading / disabled / readonly`                                     | boolean                       | false                   | Estados de edição e envio.                                |
| `followKeyboard / keyboardOffset / shortcut`                        | boolean / number / boolean    | false / 0 / true        | Acompanhamento de teclado e Ctrl/Cmd+Enter Web.           |
| `attachable / attachLabel / removeLabel / sendLabel / sendingLabel` | boolean / string              | true / English labels   | Ação de anexo e controles traduzíveis.                    |

Editor multilinha controlado com nomes de anexos removíveis. A aplicação seleciona arquivos, envia mensagens e limpa o rascunho após sucesso; o componente não envia nem limpa automaticamente. submit recebe { text, attachments }. Ctrl/Cmd+Enter envia na Web; Enter mantém a quebra de linha e a composição IME é preservada. loading bloqueia edição e ações. followKeyboard é opcional para uma camada própria; deixe desativado dentro de Screen ou Sheet que já redimensiona para evitar ajustes duplicados. A geometria Web é estimada; no nativo, Jolt fornece o acompanhamento. Slot default para conteúdo complementar. focus()/blur() atuam no editor.

Uma Screen Web que ajusta a altura e uma Sheet cuidam do posicionamento do teclado para seus filhos. Um Composer sobreposto fora desses contêineres pode acompanhar o teclado pelo Jolt. Ao sair de cena ou entrar no cache, o Composer libera esse vínculo. No Android, quando o teclado deixa pouco espaço na Sheet, o título passa a rolar com o formulário para manter o campo em edição visível.

O movimento é decoração e respeita a redução de movimento. O botão de envio ganha um impulso quando o rascunho pode ser enviado e, na Web, balança quando Ctrl/Cmd+Enter não tem o que enviar; o foco continua no editor. Ao enviar, um anel se espalha atrás do botão, sem movê-lo. Os anexos entram com um pop e saem pela própria fileira. Com `counter` e `maxLength`, a contagem muda para o tom de alerta e pulsa no último décimo, e balança ao atingir o limite. O nome acessível junta o número e `counterLabel`.

No iPad, um Composer em uma camada própria com `followKeyboard` permanece na posição original enquanto o teclado flutua. Ele volta a acompanhar o teclado quando este se encaixa na borda inferior.

## Edição na folha

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-keyboard-ios-pt.mp4"></video>

Simulador de iPhone. O teclado na tela edita o rascunho. Fechar e reabrir a folha preserva o texto.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-keyboard-android-pt.mp4"></video>

Emulador Android. O Gboard edita o rascunho na folha. O texto continua disponível após dispensar o teclado e reabrir a folha.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-keyboard-web-pt.mp4"></video>

Chromium de desktop. O teclado atualiza o rascunho controlado. Ao reabrir a folha, o texto continua disponível.

<<< @/../examples/catalog/shared/demos/ComposerDemo.vue

## Desktop

No desktop, Command-Return no Mac e Control-Enter no Windows enviam a mensagem enquanto o foco estiver em qualquer parte do composer. Não há teclado virtual para acompanhar, então `followKeyboard` e `keyboardOffset` não têm efeito; veja [Componentes de desktop](../guide/desktop-components#mcomposer).
