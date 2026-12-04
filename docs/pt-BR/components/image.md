---
title: Image
description: Uma imagem, bem apresentada.
---

# Image

Uma imagem, bem apresentada.

::: info Adicionado na alpha.7
Disponível na Mavis `0.1.0-alpha.7`.
:::

<ComponentPreview component="image" />

```vue
<m-image src="https://example.com/print.png" alt="Art print" :aspectRatio="4 / 3" />
```

Preserva o espaço durante carregamento e falha. Resultados de fontes antigas são ignorados. Usa o carregamento da plataforma, sem cache global próprio ou promessa de cancelamento de rede.

| Propriedade                 | Tipo                       | Padrão                              | Descrição                                                                                                                                                      |
| --------------------------- | -------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src`                       | `string`                   | `required`                          | Imagem local, data URI ou URL conforme a plataforma.                                                                                                           |
| `alt`                       | `string`                   | `required`                          | Descrição; texto vazio para imagem decorativa.                                                                                                                 |
| `aspectRatio`               | `number`                   | `4 / 3`                             | Proporção positiva que reserva a altura.                                                                                                                       |
| `fit`                       | `cover  /  contain`        | `cover`                             | Recorte ou encaixe da imagem.                                                                                                                                  |
| `radius`                    | `token  /  number`         | `md`                                | Raio do tema ou número.                                                                                                                                        |
| `loadingLabel / errorLabel` | `string`                   | `Loading image / Image unavailable` | Textos de carregamento e falha.                                                                                                                                |
| `reveal`                    | `fade  /  settle  /  none` | `fade`                              | Como a foto decodificada aparece.                                                                                                                              |
| `zoom`                      | `number`                   | `1`                                 | Maior escala da pinça ou do toque duplo, até 8. Acima de 1 a foto é dona da transformação, então `motionSurface` não pode ser usado.                           |
| `gesture`                   | `MotionGesture`            | —                                   | Experimental. Recebe o arraste e a pinça da foto enquanto `zoom` passa de 1, para [relações entre gestos](/pt-BR/guide/platform-motion#relacoes-entre-gestos). |

<<< @/../examples/catalog/shared/demos/ImageDemo.vue

`load` e `error` emitem a origem que terminou de carregar. Uma origem vazia mostra o fallback sem iniciar uma requisição. Se havia uma foto visível, ela desaparece gradualmente e o componente libera a imagem anterior. Se `height` estiver definido, ele tem prioridade sobre a proporção calculada; sem altura explícita, a largura e `aspectRatio` reservam o espaço.

## Revelação

Por padrão, a foto decodificada aparece com um fade. Com `reveal="settle"`, ela também entra a partir de um leve zoom e, na Web, ganha nitidez saindo de um desfoque suave. O espaço reservado brilha enquanto a imagem carrega e, se falhar, o texto de fallback desliza para o lugar em vez de surgir de repente. `reveal="none"` mostra a foto na hora.

```vue
<m-image :src="capa" alt="Farol ao entardecer" reveal="settle" />
```

A revelação acontece sempre que uma nova origem termina de decodificar. Ela nunca atrasa `load`, `error` nem o nome acessível. Com movimento reduzido, o zoom é dispensado e o fallback aparece sem deslocamento (na Web, na hora). Os renderizadores nativos fazem o fade e o assentamento, mas não aplicam desfoque, porque no iOS o recurso é um material com tonalidade e não um desfoque do conteúdo. Se você passar seu próprio `motionSurface`, a revelação embutida sai de cena.

As integrações experimentais de imagem, ícone, Sheet e Dialog estão descritas em [Imagens e física](../guide/platform-motion). Exigem Jolt RC.11 e estão incluídas no Mavis alpha.8.

## Imagens responsivas na Web

**Incluído na alpha.11.** `srcset`, `sizes`, `loading` (`eager` ou `lazy`), `decoding` (`sync`, `async` ou `auto`) e `fetchpriority` (`high`, `low` ou `auto`) são aplicados ao `<img>` interno, sem sobrescrever os padrões do navegador. IDs, classes, estilos e outros atributos do contêiner continuam no elemento externo. Mantenha um `src` de fallback e o aspectRatio reservado.

```vue
<m-image
  src="/photo-320.webp"
  srcset="/photo-320.webp 320w, /photo-960.webp 960w"
  sizes="(min-width: 800px) 50vw, 100vw"
  loading="lazy"
  decoding="async"
  fetchpriority="low"
  alt="Uma paisagem"
  :aspect-ratio="1.5"
/>
```

Alterações em src, srcset ou sizes invalidam resultados antigos de load/decode e preservam a geometria. O navegador escolhe a imagem e quando buscá-la; `loading` não garante o momento da requisição. Os atributos são exclusivos da Web. Ripple/distortion podem usar a imagem selecionada, mas dissolve com troca de fonte rejeita um srcset ativo, pois a aplicação controla a seleção responsiva.

Depois do primeiro carregamento, trocar a fonte mantém a foto anterior visível enquanto a próxima carrega. As duas se cruzam quando a nova fica pronta. A primeira foto segue a entrada configurada em `reveal`.

## Desktop

No Mac e no Windows o host carrega a imagem fora da thread de desenho, mantém o espaço reservado enquanto ela carrega e mostra o texto de erro se ela falhar. `srcset`, `sizes`, `loading`, `decoding`, `fetchpriority`, `sharedTag`, `returnEntry`, `zoom` e `gesture` são aceitos, mas não têm efeito lá. Veja [Componentes de desktop](../guide/desktop-components#mimage).
