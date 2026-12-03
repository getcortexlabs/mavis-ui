---
title: AnimatedText
---

# AnimatedText

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="animated-text" :height="1000" />

```vue
<MAnimatedText :text="headline" by="word" :replayKey="take" variant="display" />
```

| Prop                            | Type                                 | Default                    | Contract                                                                                                               |
| ------------------------------- | ------------------------------------ | -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `text / variant / tone`         | string / typography / palette        | required / title / default | Texto canônico e tipografia compartilhada.                                                                             |
| `by`                            | word or letter                       | word                       | Segmentação da animação.                                                                                               |
| `duration / stagger / distance` | number                               | 650 / 35 / 16              | Milissegundos e distância px/DIP; duração positiva, intervalo não negativo.                                            |
| `animated / appear / replayKey` | boolean / boolean / string or number | true / true / 0            | Ativar animação, entrada e repetição explícita.                                                                        |
| `delay / settle`                | number / boolean                     | 0 / false                  | Espera em ms antes da entrada, para encadear linhas; settle dá um leve impulso na linha quando a última palavra pousa. |
| `gradient`                      | `MotionTextGradientOptions`          | nenhum                     | Gradiente opcional recortado nas letras, de 2 a 8 cores; um `sheen` passa uma vez depois da entrada.                   |

Jolt controla a entrada por palavras/letras e a substituição da animação. O texto é explícito, sem marcação rica por slot. O servidor entrega texto canônico legível; a animação só começa quando o renderer está pronto. Alterar text ou replayKey repete o efeito; replay() faz o mesmo. animated=false interrompe a animação. Movimento reduzido segue a política do runtime. Não há temporizador automático de frases nem animação infinita.

`delay` segura a entrada para uma segunda linha seguir a primeira, como na legenda da demonstração. Com `settle`, a linha ganha um leve impulso quando a última palavra ou letra se encaixa; o impulso é decorativo, só toca depois de uma entrada completa e fica parado com movimento reduzido. `settle` envolve o texto numa caixa, e os atributos do app continuam indo para o próprio texto.

Com `gradient`, a entrada controla as letras enquanto roda; o gradiente assume quando ela termina, passa um `sheen` opcional uma vez e fica como preenchimento estático. Ele é liberado antes de uma nova execução, então os dois nunca pintam os mesmos glifos, e acompanha mudanças de fonte e tema. Com `animated=false` ou movimento reduzido, o gradiente estático aparece sem a passagem do brilho. O texto continua um único nó com um único nome acessível; com cores forçadas na Web, fica texto comum. Veja [gradiente e brilho no texto](../guide/platform-motion#gradiente-e-brilho-no-texto).

<<< @/../examples/catalog/shared/demos/AnimatedTextDemo.vue

## Desktop

No Mac e no Windows, cada palavra (ou cada letra, com `by="letter"`) é um rótulo nativo que sobe e aparece no lugar pelos drivers de movimento do Jolt, e a linha é lida como um nome só. Com movimento reduzido, `animated=false` ou texto com mais de 256 caracteres, aparece um rótulo parado. `settle` levanta a linha em torno do centro quando a última palavra chega. `gradient` é aceito e não tem efeito: os hosts não preenchem letras com gradiente. Veja [Componentes de desktop](../guide/desktop-components#manimatedtext).
