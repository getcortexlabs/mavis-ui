---
title: NumberFlow
---

# NumberFlow

::: info Adicionado na RC.11.1
Incluído no Mavis 0.1.0-rc.11.1 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="number-flow" :height="850" />

```vue
<MNumberFlow
  :value="revenue"
  label="Revenue"
  locale="en-US"
  :format="{ style: 'currency', currency: 'USD' }"
/>
```

| Prop                             | Tipo                         | Contrato                                                                               |
| -------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------- |
| `value`                          | `number`                     | Valor canônico finito, obrigatório.                                                    |
| `locale / format`                | `string / NumberFlowFormat`  | en-US; formatação consistente no servidor e no cliente.                                |
| `formatValue`                    | `(value: number) => string`  | Substitui a formatação por localidade.                                                 |
| `duration / animated / announce` | `number / boolean / boolean` | 650 / true / false. Anúncios educados são opcionais.                                   |
| `variant / tone / label`         | Text variant / tone / string | Tipografia e nome acessível. Variante padrão title.                                    |
| `direction / bounce`             | auto \| up \| down / number  | Sentido da rolagem dos dígitos (`auto`) e mola entre 0 e 1.                            |
| `trend`                          | `boolean`                    | `false`. Mostra uma seta decorativa verde ou vermelha com a direção da última mudança. |

O Jolt faz os dígitos rolarem enquanto o valor formatado atual continua disponível para tecnologias assistivas. Moeda, agrupamento, casas decimais e mudanças rápidas usam a mesma apresentação. O primeiro render SSR/cliente já mostra o valor final, sem contar a partir de zero. Redução de movimento assenta imediatamente. Desativar a animação interrompe o efeito. Use `formatValue` para um formatador próprio e mantenha a saída determinística no servidor e no cliente.

Com `trend`, uma seta verde surge com um pop quando o valor sobe e uma vermelha quando desce. A seta aparece a partir da primeira mudança, fica oculta das tecnologias assistivas e o nome acessível e os anúncios continuam sendo só o valor. `direction` força os dígitos a rolarem para cima ou para baixo, por exemplo numa contagem regressiva, e `bounce` ajusta a mola da rolagem.

<<< @/../examples/catalog/shared/demos/NumberFlowDemo.vue

Na Web, usa `Intl.NumberFormat`; iOS e Android usam os formatadores do sistema. `format` aceita `style` (`decimal`, `currency`, `percent`), `currency`, `currencyDisplay` (`symbol`, `code`), `useGrouping`, `minimumIntegerDigits`, `minimumFractionDigits` e `maximumFractionDigits`. Símbolos e espaçamento seguem a localidade do sistema. Para notação compacta, unidades ou regras próprias, forneça `formatValue`.

## Desktop

No Mac e no Windows, o número é um rótulo nativo formatado com `Intl.NumberFormat`; o valor novo entra por baixo ou por cima de uma vez, sem rolar dígito por dígito, e `trend` mostra a mesma seta. `bounce` não tem efeito porque os drivers do desktop fazem transições com easing, sem mola, e por enquanto `announce` só fala no Mac. Veja [Componentes de desktop](../guide/desktop-components#mnumberflow).
