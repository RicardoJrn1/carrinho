/** Textos em Português do Brasil: chave = texto exato em PT-PT (como está no código, dentro de t()/msg()). */
const strings = {
  // app/app/lista/[id]/page.js
  "'{name}' passou para a lista '{list}'": "'{name}' foi para a lista '{list}'",
  "'{name}' apagado": "'{name}' excluído",
  "'{name}' apagado da lista '{list}'": "'{name}' excluído da lista '{list}'",
  // Dicas (botão "?" na página inicial)
  "Para a direita: apaga (pode desfazer no aviso).": "Para a direita: exclui (dá para desfazer no aviso).",
  "Para a esquerda: põe no carrinho — ou tira, se já lá estiver.":
    "Para a esquerda: coloca no carrinho — ou tira, se já estiver lá.",
  "Toque no círculo de um item para o marcar como essencial: fica no topo da secção. Toque outra vez para tirar.":
    "Toque no círculo de um item para marcá-lo como essencial: ele fica no topo da seção. Toque de novo para tirar.",
  "Cada lista pode ser de um mercado ou 'Sem preferência'. Os itens sem preferência aparecem destacados nas listas dos mercados: deslize-os para a esquerda para os comprar aí.":
    "Cada lista pode ser de um mercado ou 'Sem preferência'. Os itens sem preferência aparecem destacados nas listas dos mercados: deslize-os para a esquerda para comprá-los ali.",
  "Com os itens no carrinho, toque em 'Finalizar': a compra fica nos Gastos e os preços ficam guardados para a próxima vez.":
    "Com os itens no carrinho, toque em 'Finalizar': a compra vai para os Gastos e os preços ficam salvos para a próxima vez.",
  "Toque num item para anotar o preço. Sem preço, a app mostra uma estimativa (~): o último preço, o preço estimado do mercado ou o preço médio nos supermercados.":
    "Toque em um item para anotar o preço. Sem preço, o app mostra uma estimativa (~): o último preço, o preço estimado do mercado ou o preço médio nos supermercados.",
  "Partilhe o código da família para fazerem as listas juntos. Na Família também escolhe o idioma e o tema.":
    "Compartilhe o código da família para fazerem as listas juntos. Na Família você também escolhe o idioma e o tema.",
  "Compra guardada · {store} · {total}": "Compra salva · {store} · {total}",
  "A lista passou para o grupo '{name}'": "A lista foi para o grupo '{name}'",
  "Lista base {where} em '{group}' guardada · {count}": "Lista base {where} em '{group}' salva · {count}",
  "Lista base {where} guardada · {count}": "Lista base {where} salva · {count}",
  "Escreva acima o que precisa no {store}, ou escolha dos essenciais.":
    "Digite acima o que precisa no {store}, ou escolha dos essenciais.",
  "Escreva acima o que precisa, ou escolha dos essenciais. Toque no círculo para escolher o mercado de cada item.":
    "Digite acima o que precisa, ou escolha dos essenciais. Toque no círculo para escolher o mercado de cada item.",
  "Deslize para a direita para apagar e para a esquerda para pôr no carrinho. O círculo marca como prioritário.":
    "Deslize para a direita para excluir e para a esquerda para colocar no carrinho. O círculo marca como prioritário.",
  "Preço estimado: ao mudá-lo, atualiza o preço de todos.": "Preço estimado: ao alterar, atualiza o preço para todos.",
  "Preço estimado: se o mudar, fica só nesta lista.": "Preço estimado: se alterar, fica só nesta lista.",
  "Guardar": "Salvar",

  // components/items/ItemSheet.js
  "Da última vez no {store} comprou {item} a": "Da última vez no {store} você comprou {item} por",
  "a {date}": "em {date}",
  "Guardar mesmo assim": "Salvar mesmo assim",
  "Escreva só os números: 129 = 1,29 €": "Digite só os números: 129 = 1,29 €",
  "Marca branca": "Marca própria",
  "Marca do {store} — o logótipo aparece ao lado do nome": "Marca do {store} — o logotipo aparece ao lado do nome",
  "Secção da loja": "Seção da loja",

  // components/items/ItemRow.js
  "Marca branca {store}": "Marca própria {store}",
  "marca branca {store}": "marca própria {store}",
  "Apagar {name}": "Excluir {name}",
  "Apagar": "Excluir",

  // components/items/CheckoutSheet.js
  "Valor no talão": "Valor da nota",
  "Doação na caixa": "Doação no caixa",
  "Os itens saem da lista e a compra fica no histórico. Os preços ficam guardados para estimar a próxima ida.":
    "Os itens saem da lista e a compra fica no histórico. Os preços ficam salvos para estimar a próxima ida.",
  "Guardar compra · {total}": "Salvar compra · {total}",

  // components/items/DuplicateSheet.js
  "Já está noutro mercado": "Já está em outro mercado",

  // components/items/CatalogSheet.js
  "Procurar (ex.: feijão, massa…)": "Buscar (ex.: feijão, macarrão…)",
  "Procurar no catálogo": "Buscar no catálogo",
  "Limpar pesquisa": "Limpar busca",

  // components/items/CheckoutDone.js
  "Compra guardada": "Compra salva",

  // hooks/useListActions.js
  "Não foi possível guardar": "Não foi possível salvar",
  "Sem rede: os riscos ficam guardados. Finalize quando voltar a ter ligação.":
    "Sem internet: os itens riscados ficam salvos. Finalize quando a conexão voltar.",
  "Sem ligação ao servidor. Tente finalizar daqui a pouco.": "Sem conexão com o servidor. Tente finalizar daqui a pouco.",
};

export default strings;
