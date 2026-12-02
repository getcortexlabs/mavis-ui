---
title: NotificationCenter
---

# NotificationCenter

::: info RC.12.1
Incluído na RC.12.1 para Vue + Vite, Nuxt e NativeScript.
:::

<ComponentPreview component="notification-center" :height="1100" />

```vue
<MNotificationCenter
  v-model="notifications"
  v-model:filter="filter"
  label="Inbox"
  @action="openNotification"
/>
```

| Prop                  | Type                         | Default             | Contract                                                                                           |
| --------------------- | ---------------------------- | ------------------- | -------------------------------------------------------------------------------------------------- |
| `modelValue`          | readonly MavisNotification[] | required            | ID/title únicos, description/group/time/read/disabled/dismissible/actionLabel opcionais. Até 1000. |
| `filter`              | all \| unread                | all                 | Filtro controlado; notificações ocultas permanecem no modelo.                                      |
| `animated / disabled` | boolean                      | true / false        | Layout Jolt da coleção e bloqueio de edição.                                                       |
| `label / id`          | string                       | required / optional | Nome acessível do componente e ID estável opcional.                                                |

Mensagens agrupadas, contagem de não lidas, leitura, marcar todas como lidas, dispensa e ação da aplicação compartilham um modelo controlado. Metadados desconhecidos são preservados. Entradas desabilitadas ficam intactas; dismissible=false impede remoção. Quando uma ação remove a mensagem em foco, o foco volta ao filtro. Títulos, descrições e horários opcionais são texto, nunca HTML. Rótulos da barra e ações são traduzíveis. A aplicação cuida do transporte, autorização, persistência e ações; o componente não solicita permissões de push do sistema, não assina serviços nem busca notificações.

Para alimentar a caixa de entrada com notificações push no app mobile, veja [Notificações push com o Notti](../guide/push-notifications).

`update:modelValue` → `MavisNotification[]`; `update:filter` → `all | unread`; `action` → notification ID.

Um sino ao lado do título balança quando a contagem de não lidas sobe, e a pílula da contagem pulsa. Mensagens novas chegam de cima, as dispensadas deslizam para fora enquanto as outras fecham o espaço, e cada mensagem não lida tem um ponto que surge com um pop e, depois de Marcar todas como lidas, se apaga uma após a outra. A contagem é lida como texto; sino e pontos são decoração.

O movimento usa Jolt e respeita movimento reduzido. Use `:animated="false"` para apresentação estática.

<<< @/../examples/catalog/shared/demos/NotificationCenterDemo.vue

## Desktop

No Mac e no Windows a lista, os grupos, os filtros e as ações funcionam por botões nativos, e o teclado vai para o filtro Não lidas quando o controle pressionado some. `animated` é aceito e não tem efeito, porque o movimento de região ainda não tem driver no desktop. Veja [Componentes de desktop](../guide/desktop-components#mnotificationcenter).
