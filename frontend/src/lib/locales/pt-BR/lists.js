/** Textos em Português do Brasil: chave = texto exato em PT-PT (como está no código, dentro de t()/msg()). */
const strings = {
  // Página inicial
  "As vossas listas": "Suas listas",
  "Passou o orçamento de {month}": "Você ultrapassou o orçamento de {month}",
  "Já gastou {pct}% do orçamento de {month}": "Você já gastou {pct}% do orçamento de {month}",

  // Procurar ou adicionar item
  "Procurar ou adicionar…": "Buscar ou adicionar…",
  "Procurar ou adicionar item": "Buscar ou adicionar item",
  "Nas vossas listas": "Nas suas listas",
  "por comprar": "para comprar",

  // Adicionar item a um mercado
  "'{name}' guardado — vai para '{list}' quando houver rede": "'{name}' salvo — vai para '{list}' quando houver internet",
  "Pode pôr a quantidade à frente: '2 leite'": "Você pode colocar a quantidade na frente: '2 leite'",
  "Já está em {lists}. Pode adicionar na mesma.": "Já está em {lists}. Você pode adicionar mesmo assim.",

  // Carrinho
  "Marca branca {store}": "Marca própria {store}",
  "marca branca {store}": "marca própria {store}",

  // Criar / editar lista
  "A lista base guardada neste grupo para este mercado, ou uma lista vazia.":
    "A lista base salva neste grupo para este mercado, ou uma lista vazia.",
  "Os preços que anotar ficam guardados para a vossa casa. Onde ainda não houver, usa o preço estimado.":
    "Os preços que você anotar ficam salvos para a sua casa. Onde ainda não houver, é usado o preço estimado.",
  "Preços iguais para todos. Os que anotar atualizam os preços estimados de toda a gente.":
    "Preços iguais para todos. Os que você anotar atualizam os preços estimados de todo mundo.",
  "Preços iguais para todos, atualizados pelo administrador. Os que anotar ficam só nesta lista.":
    "Preços iguais para todos, atualizados pelo administrador. Os que você anotar ficam só nesta lista.",

  // Opções da lista
  "Partilhar (WhatsApp…)": "Compartilhar (WhatsApp…)",
  "Agrupar por secção da loja": "Agrupar por seção da loja",
  "Guardar como lista base": "Salvar como lista base",
  "Eliminar a lista e todos os itens? O histórico de compras mantém-se.":
    "Excluir a lista e todos os itens? O histórico de compras é mantido.",
  "Eliminar": "Excluir",
  "Eliminar lista": "Excluir lista",

  // Grupos
  "Grupo '{name}' apagado": "Grupo '{name}' excluído",
  "Cada grupo tem as suas listas, separadas das outras (ex.: 'Casa', 'Viagem'). Até {max} grupos.":
    "Cada grupo tem suas próprias listas, separadas das outras (ex.: 'Casa', 'Viagem'). Até {max} grupos.",
  "Guardar nome": "Salvar nome",
  "Tem de haver pelo menos um grupo.": "Precisa haver pelo menos um grupo.",
  "'{name}' ainda tem {count}. Mude-as de grupo (em 'Editar lista') ou apague-as primeiro.":
    "'{name}' ainda tem {count}. Mova as listas para outro grupo (em 'Editar lista') ou exclua-as primeiro.",
  "Apagar o grupo '{name}'? As compras feitas nele ficam no histórico.":
    "Excluir o grupo '{name}'? As compras feitas nele ficam no histórico.",
  "Apagar": "Excluir",
  "Apagar {name}": "Excluir {name}",
  "Já tem {max} grupos: apague um para criar outro.": "Você já tem {max} grupos: exclua um para criar outro.",

  // Secções do catálogo (lib/catalog.js)
  "Arroz e massa": "Arroz e macarrão",
  "Frutas e legumes": "Frutas e verduras",
  "Carne, peixe e charcutaria": "Carne, peixe e frios",

  // Partilhar a lista (texto para o WhatsApp)
  "{name} (marca branca)": "{name} (marca própria)",

  // Fila de alterações
  "Sessão terminada": "Sessão encerrada",
};

export default strings;
