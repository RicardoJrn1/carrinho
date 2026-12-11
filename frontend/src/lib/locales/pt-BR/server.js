/**
 * Mensagens de erro do servidor (o backend responde sempre em PT-PT), traduzidas em lib/api.js.
 * Ao mudar uma mensagem no backend, atualize-a aqui.
 */

/** Mensagens fixas: texto exato do servidor → Brasil. */
export const SERVER_MESSAGES = {
  "Este nome de utilizador já está em uso": "Este nome de usuário já está em uso",
  "Escreva o seu nome": "Digite o seu nome",
  "Sem permissão para aceder a este recurso": "Sem permissão para acessar este recurso",
  "O seu pedido para entrar na família aguarda aprovação": "O seu pedido para entrar na família está aguardando aprovação",
  "Utilizador ou senha incorretos": "Usuário ou senha incorretos",
  "Quem entra com o código da família não pode sair dela. Use 'Terminar sessão'.":
    "Quem entra com o código da família não pode sair dela. Use 'Sair da conta'.",
  "O responsável não se pode remover a si próprio": "O responsável não pode remover a si mesmo",
  "Tem de haver pelo menos um grupo": "Tem que haver pelo menos um grupo",
  "A lista está vazia: adicione itens antes de a guardar": "A lista está vazia: adicione itens antes de salvá-la",
  "Lista guardada não encontrado(a)": "Lista salva não encontrada",
  "Lista não encontrado(a)": "Lista não encontrada",
  "Compra não encontrado(a)": "Compra não encontrada",
  "Membro não encontrado(a)": "Membro não encontrado",
  "Grupo não encontrado(a)": "Grupo não encontrado",
  "Item não encontrado(a)": "Item não encontrado",
  "Mercado não encontrado(a)": "Mercado não encontrado",
};

/** Mensagens com partes variáveis (nomes, números): [padrão, substituição]. */
export const PT_BR_SERVER_PATTERNS = [
  [/^Já tem (\d+) grupos: apague um para criar outro$/, "Você já tem $1 grupos: exclua um para criar outro"],
  [
    /^O grupo '(.+)' ainda tem (\d+) (lista|listas): mude-as de grupo ou apague-as primeiro$/,
    "O grupo '$1' ainda tem $2 $3: mova para outro grupo ou exclua antes",
  ],
  [
    /^Já existe na família alguém chamado '(.+)' que entra com utilizador e senha\. Entre com utilizador e senha, ou use outro nome\.$/,
    "Já existe na família alguém chamado '$1' que entra com usuário e senha. Entre com usuário e senha, ou use outro nome.",
  ],
  [
    /^Esta lista é só do (.+)\. Para escolher outro mercado, mude o ícone da lista para 'Sem preferência'\.$/,
    "Esta lista é só do $1. Para escolher outro mercado, mude o ícone da lista para 'Sem preferência'.",
  ],
  // Validação dos formulários: "Campo: problema"
  [/^Utilizador: use 3 a 30 letras, números, ponto, hífen ou underscore \(sem espaços\)$/, "Usuário: use de 3 a 30 letras, números, ponto, hífen ou sublinhado (sem espaços)"],
  [/^Utilizador: (.+)$/, "Usuário: $1"],
  [/^(.+) não encontrado\(a\)$/, "$1 não encontrado"],
];

/** Mensagens do próprio cliente HTTP (lib/api.js). */
export const CLIENT_MESSAGES = {
  "Sem ligação ao servidor. Tente novamente.": "Sem conexão com o servidor. Tente novamente.",
  "O servidor está a acordar. Tente de novo dentro de alguns segundos.":
    "O servidor está acordando. Tente de novo em alguns segundos.",
  "Algo correu mal.": "Algo deu errado.",
};
