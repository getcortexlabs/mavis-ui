---
title: Scheduler
---

# Scheduler

Na Web e no NativeScript, use `gestureFor(id, action)` para coordenar uma alça com outro reconhecedor. Retorne uma referência estável para cada evento e ação (`move` ou `resize`). O horário final respeita `slotMinutes`.

::: info RC.12.1
Incluído na RC.12.1 para Vue + Vite, Nuxt e NativeScript.
:::

<ComponentPreview component="scheduler" :height="1100" />

```vue
<MScheduler
  v-model="events"
  v-model:date="date"
  timeZone="America/Sao_Paulo"
  label="Studio"
  :days="7"
/>
```

| Prop                                  | Type                                  | Default             | Contract                                                                                                                       |
| ------------------------------------- | ------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `modelValue / date / timeZone`        | SchedulerEvent[] / CivilDate / string | required            | ID/title estáveis e start/end em milissegundos de época; fuso IANA explícito. Até 500 eventos, duração máxima de 31 dias.      |
| `days / startHour / endHour`          | 1\|7 / number / number                | 7 / 8 / 19          | Vista diária/semanal e limites inteiros ordenados de 0–24 horas.                                                               |
| `slotMinutes / hourHeight / dayWidth` | number                                | 15 / 80 / 180       | Divisor de uma hora de 5–60 minutos; altura 48–180 e largura 140–500px/DIP.                                                    |
| `now`                                 | number \| null                        | null                | Instante atual em milissegundos de época. Marca uma linha no dia correspondente; o app atualiza o valor com o passar do tempo. |
| `disambiguation`                      | reject \| earlier \| later            | reject              | Horários locais repetidos exigem escolha explícita; horários inexistentes são rejeitados.                                      |
| `animated / disabled`                 | boolean                               | true / false        | Layout Jolt e bloqueio de edição. Eventos podem ser bloqueados individualmente.                                                |
| `label / id`                          | string                                | required / optional | Nome acessível do componente e ID estável opcional.                                                                            |

Eventos sobrepostos ocupam faixas separadas; eventos de vários dias são divididos em segmentos diários. Uma lista textual expõe todos os eventos, inclusive curtos/recortados, com deslocamentos de fuso para distinguir horários repetidos. Selecione um evento para mover por intervalo/dia ou redimensionar com botões explícitos. Segmentos grandes de um único dia oferecem alças de movimento/redimensionamento; segmentos curtos usam os mesmos controles explícitos. O arraste fica limitado aos dias/horários visíveis e segue slotMinutes. Alterações externas de modelo/data/fuso cancelam rascunhos. Mover preserva a duração transcorrida; redimensionar resolve o horário local no fuso escolhido. Usa Intl na Web e formatadores nativos em iOS/Android. Movimento reduzido desliga a acomodação decorativa. Não inclui recorrência, recursos, persistência remota, sincronização de calendários ou resolução automática de conflitos.

`update:modelValue` → `SchedulerEvent[]`; `update:date` → `CivilDate`; `change` → `{id,start,end,kind}`; `select` → event ID; `error` → message.

Ao trocar de período, os dias e eventos chegam do lado de onde vieram. Um evento seguro se ergue um pouco, um evento alterado ou selecionado dá um pequeno pulo e uma alteração recusada faz o evento e a mensagem balançarem. Com `now`, uma linha marca o horário atual no seu dia e o ponto emite uma onda a cada minuto; a linha é decoração e deixa o ponteiro passar.

O movimento usa Jolt e respeita movimento reduzido. Use `:animated="false"` para apresentação estática.

Enquanto o arraste permanece no mesmo dia e horário da grade, o agendador reutiliza a proposta. Ao cruzar um intervalo, recalcula a hora no fuso selecionado. Na Web, só a alça ativa observa a rolagem e o redimensionamento da janela durante o arraste.

Na Web, o Jolt acompanha o movimento da alça. O evento sobe ligeiramente sem mudar de escala, preservando a distância entre ponteiro e horário.

<<< @/../examples/catalog/shared/demos/SchedulerDemo.vue

## Desktop

As visões de dia e de semana, as faixas, a lista de eventos e os botões de mover e redimensionar são os compartilhados, e as alças de um evento alto se arrastam com o ponteiro ou andam pelas setas, sempre no passo de `slotMinutes`; os horários são lidos com Intl no `timeZone`, como na Web. Os eventos entram e reagem como nas outras plataformas, mas os vizinhos de um evento movido não deslizam até as novas faixas e, como em todas as plataformas, o scheduler não cria eventos. Veja [Componentes desktop](../guide/desktop-components#mscheduler).
