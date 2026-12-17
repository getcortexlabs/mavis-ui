# Estabilidade e atualização

A Mavis 0.1.0 inicia a linha estável com [Jolt 0.1.0](https://github.com/rafaelaugustos/jolt/releases/tag/v0.1.0). Use a mesma versão da Mavis em todos os hosts do projeto. Os nove pacotes publicados em conjunto são o núcleo, Web, NativeScript, desktop, criador e os quatro adaptadores diretos de framework.

## Compatibilidade

As versões 0.1.x preservam imports públicos estáveis, propriedades, eventos, slots e comportamento documentado. Uma mudança incompatível nessas APIs exige uma nova versão minor com guia de migração. Recursos marcados como experimentais e imports de `/experimental` podem mudar em um patch. Arquivos internos de `dist`, classes CSS internas e o formato do HTML gerado não fazem parte da API pública.

| Ambiente | Suporte na linha 0.1.x |
| --- | --- |
| Vue Web | API de cliente estável. [SSR, hidratação e geração estática com Nuxt](./nuxt) em validação experimental. |
| NativeScript-Vue | API de cliente estável em iOS e Android. Confira os limites de acessibilidade e de desempenho em dispositivos físicos. |
| macOS e Windows | Hosts experimentais com [contrato por componente](./desktop-components). |
| Angular, React, Svelte e Solid no NativeScript | [Adaptadores diretos](./native-adapters) experimentais com cobertura parcial. |

## Migração da RC.27

1. Revise o [plano de atualização](./create#update). Para projetos manuais, troque as versões dos pacotes Mavis usados no projeto e do Jolt por `0.1.0`. Atualize também `@rafaelaugusto/jolt-native` se já estiver instalado.
2. Reinstale as dependências e registre os arquivos de lock de cada host. Recompile os apps móveis e desktop. Os gestos no Android usam código nativo do Jolt.
3. Verifique a navegação, o foco e o movimento reduzido. O swipe de abas exige `swipe`. Galeria e calendário aceitam gestos horizontais por padrão. O [relatório de custo](./component-costs) ajuda a revisar as importações.

O canal npm `latest` distribui versões estáveis. O canal `rc` mantém a última prévia. Para voltar, restaure os manifestos e arquivos de lock anteriores, reinstale e recompile.

Layouts profundos ainda podem ficar lentos ([#56](https://github.com/getcortexlabs/mavis-ui/issues/56)). Há validações pendentes para [status fora da área visível no VoiceOver](https://github.com/getcortexlabs/mavis-ui/issues/54), [opções desabilitadas no iOS](https://github.com/getcortexlabs/mavis-ui/issues/112) e [estados de seleção no Windows](https://github.com/getcortexlabs/mavis-ui/issues/489).
