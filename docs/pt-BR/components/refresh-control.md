---
title: RefreshControl
---

# RefreshControl

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="refresh-control" :height="1000" />

```vue
<MRefreshControl label="Your morning edition" :refresh="refreshStories">
  <Stories :items="stories" />
</MRefreshControl>
```

| Prop                                                                                    | Type                   | Default        | Contract                                       |
| --------------------------------------------------------------------------------------- | ---------------------- | -------------- | ---------------------------------------------- |
| `label / refresh`                                                                       | string / RefreshAction | required       | Nome acessível e operação da aplicação.        |
| `height / threshold`                                                                    | number                 | 480 / 80       | Altura e distância do gesto em px/DIP.         |
| `disabled`                                                                              | boolean                | false          | Cancela trabalho pendente e pausa a interação. |
| `refreshLabel / refreshingLabel / successLabel / errorLabel / retryLabel / cancelLabel` | string                 | English labels | Traduza cada estado e ação.                    |

Puxe no topo ou use o botão Atualizar. Forneça refresh(context) assíncrono. context.signal permite cancelamento e context.commit(() => atualizarEstado()) protege a atualização contra respostas antigas. Aplique resultados dentro de commit; escritas arbitrárias da aplicação não podem ser desfeitas. Uma solicitação por vez. Cancelamento, desabilitação, desativação por KeepAlive e desmontagem invalidam a solicitação atual. Rótulos de erro e sucesso são configuráveis. Métodos expostos: refresh() e cancel(). O componente possui região rolável com altura definida e cabeçalho de estado; não cria uma Page nativa.

Passe chaves de texto estáveis em `itemKeys` e renderize cada linha no slot `#item="{ itemKey, index }"`. Para inserir no início, use `preserveAnchor(change)` na referência do componente. Durante uma atualização, `context.commit(change)` já preserva a linha visível. Ao trocar de feed, mude `sourceKey` para cancelar a requisição anterior e voltar ao topo.

A linha de estado traz uma marca decorativa para cada estado: uma seta em repouso, um anel girando durante a atualização, um check que surge ao concluir e um alerta que balança no erro. No NativeScript essa marca é o único indicador de atualização, e o leitor de tela anuncia `refreshingLabel`, `successLabel` ou `errorLabel` quando uma atualização começa, conclui ou falha. Linhas adicionadas depois da primeira renderização, como as novas histórias confirmadas por uma atualização ou um novo feed, chegam em sequência. Com movimento reduzido, as linhas não fazem a entrada e a marca não se desloca.

<<< @/../examples/catalog/shared/demos/RefreshControlDemo.vue

```ts
async function refreshStories(context: RefreshContext) {
  const response = await fetch('/api/stories', { signal: context.signal })
  if (!response.ok) throw new Error('Could not refresh')
  const items = await response.json()
  await context.commit(() => {
    stories.value = items
  })
}
```

## Desktop

No desktop não existe o gesto de puxar. Um botão Atualizar na barra executa a ação, e `mod+R` faz o mesmo (Command-R no Mac, Control-R no Windows) enquanto o controle está na tela; o mesmo botão cancela uma atualização em andamento, e a linha de status abaixo dele mostra cada estado. `threshold` é aceito sem efeito, e o Windows ainda não anuncia os estados. Veja [Componentes de desktop](../guide/desktop-components#mrefreshcontrol).
