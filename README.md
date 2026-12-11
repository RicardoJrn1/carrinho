# 🛒 Carrinho — lista de compras da família

Lista de compras partilhada por família, separada por mercado (Pingo Doce, Continente, Intermarché, Lidl, Aldi, Mercadona, Auchan e mercados próprios), com os logótipos de cada mercado, com calculadora de preços, histórico de gastos e previsão para a próxima ida.

| Parte    | Tecnologia                                                   | Pasta       |
| -------- | ------------------------------------------------------------ | ----------- |
| Frontend | Next.js 15 (App Router) + React 19, Tailwind 4, Framer Motion, SWR | `frontend/` |
| Backend  | Java 21 + Spring Boot 3.3 (Web, JPA, Security/JWT, Validation) | `backend/`  |
| Base de dados | H2 em ficheiro (desenvolvimento) · PostgreSQL (produção) | —           |

---

## Como correr

**Requisitos:** Node 20+ e **JDK 21**. Não é preciso instalar o Maven: o projeto usa o *Maven Wrapper* (`mvnw`).

Instalar o JDK 21 no Windows (depois feche e reabra o terminal):

```powershell
winget install EclipseAdoptium.Temurin.21.JDK
java -version   # deve mostrar 21
```

Abra **dois terminais**:

```powershell
# Terminal 1 — Backend → http://localhost:8080
cd backend
.\mvnw.cmd spring-boot:run          # Linux/macOS: ./mvnw spring-boot:run

# Terminal 2 — Frontend → http://localhost:3001
cd frontend
npm install
npm run dev -- -p 3001
```

> No PowerShell do Windows use `;` em vez de `&&` para encadear comandos, e `.\` antes de `mvnw.cmd`.

O frontend encaminha `/api/*` para o backend (ver `frontend/next.config.mjs`), por isso não há configuração de CORS a fazer em desenvolvimento.

Testes do backend: `./mvnw test` (teste de integração com o fluxo completo: registo → família → lista → riscar → finalizar → histórico/preços → isolamento entre famílias).

### Produção

> Passo a passo para publicar grátis (Neon + Render + Vercel): **[DEPLOY.md](DEPLOY.md)**.


Backend com `SPRING_PROFILES_ACTIVE=prod` e as variáveis:

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL`, `DATABASE_USER`, `DATABASE_PASSWORD` | PostgreSQL |
| `JWT_SECRET` | segredo dos tokens (mín. 32 caracteres aleatórios) — **obrigatório mudar** |
| `CORS_ORIGINS` | domínio do site, ex.: `https://carrinho.pt` |
| `PRICE_ADMINS` | (opcional) nomes de utilizador que gerem os preços estimados, separados por vírgulas — por omissão `ricardo,fabricio` |

Frontend: `BACKEND_URL` e `NEXT_PUBLIC_SITE_URL` (ver `frontend/.env.example`).

---

## Estrutura de pastas

Os dois lados estão organizados **por funcionalidade**: tudo o que diz respeito a "listas" está junto, tudo o que diz respeito a "compras" está junto, etc. Para mexer numa funcionalidade, normalmente só precisa de abrir uma pasta.

### Backend — `backend/src/main/java/com/carrinho/`

```
auth/      Registo, login, JWT (JwtService, JwtAuthFilter)
user/      Entidade User + repositório
family/    Família/casa, código de convite, membros
store/     Mercados (globais + personalizados por família)
list/      Listas e itens (adicionar, riscar, mover de mercado, preço)
trip/      "Finalizar compra": histórico de compras e estatísticas de gastos
group/     Grupos de listas (ex.: «Casa», «Viagem»), até 5 por casa; ListGroupSync põe as listas antigas em «Casa»
savedlist/ Listas base: uma por grupo e mercado, para começar listas novas com os mesmos itens
price/     Preços da casa (histórico), preços estimados (de todos), preços médios (TypicalPrices) e comparação entre mercados
admin/     Administração (só PRICE_ADMINS): números da app e importação de preços de uma nota de compras
config/    Segurança, CORS, propriedades, mercados pré-carregados (StoreSeeder)
common/    Erros da API, utilizador atual, utilitários de texto
```

Cada pasta de funcionalidade segue o mesmo padrão:
`Entidade.java` → `EntidadeRepository.java` → `EntidadeService.java` (regras de negócio) → `EntidadeController.java` (endpoints) + `EntidadeDtos.java` (formatos de pedido/resposta).

### Frontend — `frontend/src/`

```
app/                      Rotas (cada pasta = um URL)
  (auth)/entrar, criar-conta   Login e registo ("/" redireciona para /entrar — ver next.config.mjs)
  app/                    Área privada (/app), protegida pelo AuthGuard
    page.js               As listas
    lista/[id]/page.js    Uma lista: separadores por mercado, calculadora, finalizar
    historico/            Gastos por mercado + últimas compras
    precos/               Comparação de preços (filtro por mercado)
    admin/                Administração: números da app; admin/importar = preços de uma nota de compras
    familia/              Convite, membros, mercados, sair
    boas-vindas/          Criar ou entrar numa família
  manifest.js, robots.js, sitemap.js, icon.svg   SEO / PWA

components/
  ui/         Peças genéricas: Button, Input, BottomSheet, Toast, Card, …
  layout/     AppShell, AuthGuard, BottomNav, PageHeader
  items/      Itens da lista: ItemRow, ItemSheet (calculadora), StoreTabs, CartBar, CheckoutSheet, …
  lists/      Cartões e formulários de listas
  stores/     StoreBadge, StorePicker, NewStoreSheet
  history/    Cartões de estatísticas e talão
  auth/       Formulário de login/registo
  help/       HelpSheet: as dicas do botão "?" da página inicial

hooks/        useApi (leitura de dados via SWR) · useListActions (ações com atualização otimista) · useActiveGroup (grupo aberto)
context/      AuthContext (sessão do utilizador) · LanguageContext (idioma)
lib/          api.js (cliente HTTP) · format.js (euros, datas) · totals.js (cálculos da calculadora) · stores.js · groups.js (grupo aberto, sameGroup) · receipt.js (ler uma nota de compras)
  locales/    pt-BR/: textos do Português do Brasil (ver i18n.js)
```

**Temas (Moderno, Moderno escuro, Cartoon):** escolhidos em Família → Aparência e guardados no dispositivo.
- Todas as cores, cantos, sombras e fontes de cada tema estão em `frontend/src/app/globals.css`, com nomes **por função** (`bg-canvas`, `text-fg`, `bg-primary`, `bg-accent-fill`, `rounded-card`…). Para mudar o visual de um tema, mexa só nesse ficheiro.
- Lista de temas e arranque sem "piscar": `frontend/src/lib/theme.js`; estado: `frontend/src/context/ThemeContext.js`; seletor: `frontend/src/components/settings/ThemePicker.js`.
- Diferenças de estrutura usam as variantes `cartoon:` e `moderno:` (ex.: `moderno:hidden`). Emojis só aparecem no Cartoon, através de `components/ui/ThemedIcon.js` (no Moderno mostra um ícone).

**Idioma (Português de Portugal ou do Brasil):** escolhido em Família → Idioma (ou em PT · BR, no ecrã de entrar) e guardado no dispositivo. Sem escolha, segue o idioma do browser.
- O texto escreve-se no código em PT-PT. O que muda no Brasil passa por `t()` (`frontend/src/lib/i18n.js`): `t("Guardar")`, `t("Grupo «{name}» criado", { name })`.
- As versões do Brasil estão em `frontend/src/lib/locales/pt-BR/`, com o texto PT-PT exato como chave, e só têm os textos que mudam. Ao mudar um texto que está dentro de `t()`, mude também a chave no dicionário (senão aparece em PT-PT).
- As mensagens de erro do servidor vêm em PT-PT e são traduzidas em `lib/api.js` (`locales/pt-BR/server.js`). Ao mudar uma mensagem no backend, atualize-a lá.
- Nomes de produtos, mercados, preços (€) e datas não mudam.
- A página abre sempre em PT-PT (é assim que vem do servidor) e passa logo ao idioma do dispositivo (`context/LanguageContext.js`), para não haver erros de hidratação.

**Mercados e logótipos:**
- Lista de mercados predefinidos: `backend/.../config/StoreSeeder.java` (é sincronizada a cada arranque; mercados retirados, como o Minipreço → Auchan, são fundidos no substituto).
- Logótipos: ficheiros em `frontend/public/logos/` + uma linha em `frontend/src/lib/storeLogos.js`. Para trocar um logótipo basta substituir o ficheiro (de preferência um ícone quadrado).

---

## API (resumo)

Todas as rotas (exceto `/api/auth/*`) exigem `Authorization: Bearer <token>`.

| Método | Rota | Descrição |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | Criar conta / entrar com utilizador e senha → `{ token, user }` |
| POST | `/api/auth/family` | Entrar só com `{ inviteCode, name }` (cria o membro na 1.ª vez) → `{ token, user }` |
| GET | `/api/me` | Utilizador atual |
| GET/POST | `/api/families/me`, `/api/families`, `/api/families/join`, `/api/families/leave` | Família (entrar com código = pedido pendente) |
| PATCH | `/api/families/me` | Só o responsável: mudar o nome da casa |
| PUT | `/api/families/me/budget` | Qualquer membro: orçamento mensal (`{ monthlyBudget }`; `null`/0 tira) |
| POST/DELETE | `/api/families/members/{id}/approve`, `/api/families/members/{id}` | Só o responsável: aprovar / recusar ou remover membro |
| GET/POST | `/api/stores` | Mercados visíveis / criar mercado da família |
| GET/POST | `/api/groups` | Grupos da casa com o número de listas (cria «Casa» se não houver nenhum) / criar (`{ name }`, até 5) |
| PATCH/DELETE | `/api/groups/{id}` | Mudar o nome (`{ name }`) / apagar (só sem listas e se não for o último; as listas base dele saem com ele, as compras ficam sem grupo) |
| GET/POST | `/api/lists` | Listas da família (cada uma com `groupId`) / criar (`priceMode`: `ESTIMATED` ou `OWN`; `groupId`, por omissão o primeiro grupo) |
| GET/PATCH/DELETE | `/api/lists/{id}` | Detalhe (itens com estimativa de preço) / renomear, mudar `priceMode` ou mudar de grupo (`groupId`) / eliminar |
| POST | `/api/lists/{id}/items` | Adicionar item |
| PATCH/DELETE | `/api/items/{id}` | Editar (riscar, `priority`, preço, quantidade, mercado, `category`/`clearCategory`, `storeBrand`, `listId` para passar a outra lista) / remover. Numa lista "sem preferência", um item riscado com mercado passa para a lista desse mercado |
| POST | `/api/lists/{id}/checkout` | Finalizar compra num mercado (`{ storeId, amount?, donation? }`: valor do talão corrigido e doação) |
| POST | `/api/trips/{id}/undo` | Desfazer uma compra: os itens voltam riscados à lista (`{ listId }`) |
| GET | `/api/trips`, `/api/trips/{id}` | Histórico de compras |
| PATCH | `/api/trips/{id}` | Corrigir uma compra (`{ amount, donation }`) |
| GET | `/api/stats` | Gastos do mês, últimos 6 meses (`months`), orçamento, por mercado e previsão da próxima ida |
| GET | `/api/prices?q=&source=&limit=` | Último preço de cada produto em cada mercado (`source`: `own` = da casa, `estimated` = estimados, `mixed`; `limit` até 500, por omissão 200) |
| GET | `/api/prices/settings` | `{ manager }`: se o utilizador é administrador (os nomes dos administradores não são enviados) |
| GET | `/api/admin/stats` | Só administradores: utilizadores, famílias, listas e compras (só contagens) |
| POST | `/api/admin/prices` | Só administradores: grava preços estimados de um mercado (`{ storeId, items: [{ name, unitPrice, unit, packSize?, packUnit?, storeBrand }] }`) → `{ created, updated }` |
| GET | `/api/items/open` | Resumo dos itens em todas as listas da família, com o `groupId`, `priority` e a estimativa de cada um (o frontend filtra pelo grupo) |
| POST | `/api/lists/{id}/save` | Guarda a lista como lista base do grupo e do mercado dela (sem corpo; substitui a anterior) |
| GET | `/api/saved-lists` | Listas base (`groupId`, `storeId`); ao criar uma lista use `savedListId` para copiar os itens |

### Tipos de lista

- **Lista de um mercado** (ícone = logótipo, ex.: Pingo Doce): todos os itens são desse mercado. Não há separadores nem troca de mercado; o backend garante a regra (itens novos vão sempre para esse mercado e não se pode mudá-los). Ao mudar uma lista para um mercado, todos os itens passam para ele. No arranque, `list/StoreListSync.java` corrige listas antigas que não cumpram a regra.
- **Sem preferência** (ícone 🛒): cada item pode ir para um mercado diferente, com separadores por mercado.

### Item repetido noutro mercado

Ao adicionar um produto que já está noutra lista do mesmo grupo (ex.: «Arroz» no Pingo Doce e agora no Continente), aparece um aviso (`components/items/DuplicateSheet.js`) com:
- onde já está e em que quantidade;
- o último preço pago em cada mercado e quanto se poupa no mais barato;
- **Mover** (tira do outro mercado e adiciona aqui, com o nome e a quantidade que tinha), **Ficar nos dois mercados** ou **Cancelar** (o texto fica no campo).

A comparação de nomes ignora maiúsculas e acentos (`lib/text.js` no frontend = `TextUtils.normalize` no backend).

### Essenciais (catálogo de itens)

Na barra de adicionar há um botão de grelha que abre o catálogo de essenciais: itens comuns por categoria (tipos de arroz, massa, feijão, lacticínios, limpeza…). Basta tocar para adicionar, e os que já estão na lista aparecem com ✓. Ao escrever, as sugestões juntam o que a família já comprou (com preço) e os itens do catálogo.

Para acrescentar ou mudar itens, edite `frontend/src/lib/catalog.js`. Os sinónimos servem só para a pesquisa: "macarrão" encontra as massas e "presunto" encontra o fiambre.

### Grupos de listas

Os grupos são pastas de listas (ex.: «Casa», «Viagem»). Cada lista está num grupo. Há até **5 grupos por casa** e sempre pelo menos um.
- **Na página inicial:** separadores com o nome e o número de listas de cada grupo. A página mostra só as listas, a pesquisa e o carrinho do grupo aberto. O grupo aberto fica guardado no dispositivo, e abrir uma lista abre o grupo dela.
- **Gerir:** botão **Grupos**, ao lado dos separadores (ou Família → **Grupos**): criar, mudar o nome e apagar. Só se apaga um grupo sem listas, e nunca o último. As compras feitas nele ficam no histórico.
- **Mudar uma lista de grupo:** ⋯ → **Editar lista** → **Grupo**. Os itens vão com a lista.
- **Cada grupo é separado:** os itens "sem preferência", o aviso de item repetido, a passagem automática para a lista do mercado e o total do carrinho só contam listas do mesmo grupo.
- **Gastos:** continuam todos juntos. No histórico, cada compra mostra o grupo (quando há mais de um).
- **Listas antigas:** no arranque, `group/ListGroupSync.java` põe as listas e as listas base sem grupo no grupo «Casa».
- Código: `group/GroupService.java` (limite `MAX_GROUPS`), `lib/groups.js`, `hooks/useActiveGroup.js`, `components/lists/GroupTabs.js` e `GroupsSheet.js`.

### Lista base

Cada grupo tem **uma lista base por mercado** (ex.: a compra habitual do Pingo Doce na «Casa»).
- **Guardar:** ⋯ → **Guardar como lista base**. Substitui a lista base anterior desse grupo e mercado.
- **Usar:** ao criar uma lista desse mercado nesse grupo, aparece **Começar com**: "Lista base" (os itens são copiados por marcar, com o preço de cada um nesse mercado) ou "Lista vazia".
- Código: `savedlist/SavedListService.java` e `components/lists/ListFormSheet.js`.

### Preços: estimados ou os nossos

Ao criar uma lista (ou em ⋯ → Editar lista) escolhe-se **Preços**:
- **Estimados** (por omissão): os preços são iguais para todos os utilizadores da app e só os administradores os mudam (`PRICE_ADMINS`, por omissão os utilizadores `ricardo` e `fabricio`; quem entra só com o código da família nunca é administrador). Na app aparece só "atualizados pelo administrador", sem nomes.
  - Um preço escrito por um gestor numa destas listas atualiza o preço estimado desse produto nesse mercado, para todos.
  - Um preço escrito por outra pessoa fica só nesse item, não muda os estimados.
  - Os mercados criados por uma família não têm preços estimados: aí o preço fica guardado na casa.
- **Os nossos:** cada preço escrito fica guardado como **o preço desse produto nesse mercado para a casa**. Quando a casa ainda não tem preço para um produto, usa-se o estimado.
- Na primeira vez que o backend arranca sem preços estimados, eles são preenchidos com os últimos preços guardados nas casas dos gestores (`price/ReferencePriceSeeder.java`).
- A página Preços tem dois separadores: **Estimados** e **Da casa**, e um filtro por mercado (**Todos** compara os mercados; um mercado mostra só os preços dele e se há mais barato noutro).
- **Importar uma nota de compras** (Administração → Importar preços): escolhe-se o mercado e cola-se o texto da nota (uma linha por produto, com o preço no fim). A app lê cada linha (`lib/receipt.js`):
  - "(0,638 kg)" → preço ao kg; "(2 un.)" → preço de uma unidade; "800g", "2x75g" → tamanho da embalagem;
  - a marca própria do mercado ("PD" no Pingo Doce, "Hacendado" no Mercadona…) e as siglas da etiqueta saem do nome;
  - o nome passa ao do catálogo quando corresponde ("Coxa de frango s/pele" → "Coxas de frango"), para a estimativa aparecer nas listas; "usar este" volta ao nome da nota;
  - o mesmo produto repetido junta-se numa linha, com o preço médio.
  Revê-se tudo (nome, preço, /un ou /kg, embalagem, marca própria) e grava-se como preços estimados desse mercado.
- **Preço médio** (`backend/src/main/resources/typical-prices.csv`, lido por `price/TypicalPrices.java`): preços típicos nos supermercados portugueses para os produtos do catálogo (pesquisa de dezembro de 2026: Ativos.pt, DECO PROteste, sites dos mercados e uma nota do Pingo Doce; os que não tinham fonte estão marcados como "estimativa"). Só contam quando o produto não tem nenhum preço guardado; o item mostra "preço médio". Assim que o administrador anota ou importa um preço, passa a valer esse. Preços ao kg só se usam em itens ao kg ou sem unidade. Para atualizar, edite o CSV (o nome tem de ser o do catálogo).

Em qualquer dos modos:
- Ao adicionar o produto nesse mercado (à mão, pelos essenciais ou pela lista base), o item já vem com o preço. Se o preço era ao kg, a unidade também vem.
- Ao mudar um item de mercado, passa a ter o preço do mercado novo; se não houver, mostra a estimativa "~".
- Nos preços da casa, corrigir o preço no mesmo dia substitui o anterior. Num outro dia, cria um registo novo, e o histórico fica na página Preços.
- Ao guardar um preço, se outro mercado foi mais barato da última vez, aparece o aviso **"Há mais barato"**, com a opção **Guardar mesmo assim**.

Código: `PriceService.remember` / `lastAt` / `lookup`, `PriceAdmins` e `ReferencePrice` (backend); `ItemSheet.js` e `ListFormSheet.js` (frontend).

### Administração

Para os administradores (`PRICE_ADMINS`), em Família → **Administração** (`/app/admin`):
- **Números da app:** utilizadores (com senha, só com código, à espera de aprovação, sem família, novos em 7 e 30 dias), famílias (e quantas compraram nos últimos 30 dias), listas e compras. Só contagens, sem nomes nem dados das famílias.
- **Importar preços:** ver "Preços: estimados ou os nossos".
- Código: `admin/` (backend) e `app/app/admin/` (frontend). Os outros utilizadores não veem a entrada e a API responde 403.

### Finalizar a compra

- **Corrigir o valor:** se o talão não bate certo com a soma dos itens, toque em **Corrigir** e escreva o valor do talão. A diferença aparece logo abaixo.
- **Doação na caixa:** Nenhuma, 1 €, 2 €, 5 € ou **Outro** (qualquer valor). Soma-se ao **Total pago**.
- Ao guardar aparece uma pequena animação (um visto e o total), que dura menos de 2 segundos e respeita "reduzir movimento" do telemóvel (`components/items/CheckoutDone.js`).
- Depois, no histórico, o talão mostra a soma dos itens, o valor corrigido e a doação. **Corrigir valor ou doação** permite mudá-los mais tarde.
- Os gastos, o orçamento e a "previsão" contam o total pago (compras + doação).

### Gestos de um item

- **Deslizar para a direita:** apaga. Também se pode apagar nos detalhes do item.
- **Deslizar para a esquerda:** põe no carrinho (ou tira, se já lá está).
- **Tocar no círculo:** marca como **prioritário** (essencial nesta compra): fica com uma estrela e no topo da sua secção. Num item já no carrinho, o círculo (✓) tira-o do carrinho.
- **Tocar no nome:** abre os detalhes (preço, quantidade, mercado).

É preciso arrastar cerca de um terço do item (ou um movimento rápido); um arrasto curto volta ao sítio sem fazer nada. O scroll vertical continua a funcionar. Código: `components/items/ItemRow.js`.

O aviso de "apagado" tem um botão **Desfazer**, que volta a pôr o item igual. "Compra guardada" também tem **Desfazer**: os itens voltam riscados à lista e a compra sai do histórico.

### Secções da loja

Os itens aparecem arrumados pela ordem em que se percorre um supermercado: frutas e legumes, padaria, talho e peixe, lacticínios, mercearia, doces e snacks, bebidas, limpeza, higiene, casa, animais e congelados (no fim, para não aquecerem). Os riscados ficam em "No carrinho".
- **Secção automática:** vem do nome do item.
  - Palavras-chave: "biscoito", "gomas" e "chocolate" vão para Doces e snacks; "pilhas" para Casa; "ração" para Animais.
  - Catálogo dos essenciais: o nome exato, a primeira palavra ("Iogurte de morango" vai para os lacticínios) ou um sinónimo ("Coca-Cola" vai para as bebidas).
  - O que não se reconhece vai para "Outros".
- **Mudar a secção:** nos detalhes do item → **Secção da loja**. Fica lembrada para esse produto em toda a família (tabela `product_category`) e aplica-se logo aos itens iguais. "Automática" volta a adivinhar pelo nome.
- **Ligar e desligar:** em ⋯ → **Agrupar por secção da loja**. É uma preferência de cada telemóvel.
- **Código:** `sectionOf(nome, categoria)` em `lib/catalog.js`. Para acrescentar palavras-chave, edite `keywords` de cada secção.

### Detalhes ao adicionar

Ao adicionar um item escrito na barra, abrem logo os detalhes, já com o preço que houver e a quantidade, para confirmar ou corrigir (botão **Concluir**). Os itens tocados nos essenciais entram direto.

**Pôr no carrinho não abre nada:** deslizar para a esquerda só põe o item no carrinho. Para mudar o preço depois, toque no nome do item.

Desliga-se em ⋯ → **Abrir detalhes ao adicionar** (preferência de cada telemóvel).

### Itens "sem preferência"

Itens sem mercado escolhido (numa lista 🛒) aparecem **em todas as listas de mercado**, na sua secção (ex.: "Pão" em Padaria), com destaque: moldura tracejada e "Sem preferência · lista «…»". Também aparecem nos separadores de mercado de uma lista 🛒.
- **Deslizar para a esquerda** ("comprar aqui") transfere o item para este mercado: fica riscado em "No carrinho", muda para esta lista e entra nesta compra. Deixa de aparecer como "sem preferência" nos outros mercados. O preço que já tinha mantém-se e fica a ser o preço deste mercado.
- **Deslizar para a direita** apaga o item da lista de onde vem (ex.: da lista geral, sem sair da lista do Pingo Doce), com **Desfazer**.
- **Tocar no círculo** marca-o como prioritário (na lista de onde vem).
- **Tocar no nome** abre a lista de onde vem.
- **Comprado num mercado, numa lista 🛒:** ao riscar um item com mercado escolhido (ex.: Mercadona), ele passa sozinho para a lista mais recente desse mercado no mesmo grupo, se houver. Aparece o aviso «X passou para a lista Y», com **Abrir**. Assim, no total da página inicial, cada mercado aparece uma só vez. Se não houver lista desse mercado, o item fica onde está.

### Marca branca

Nos detalhes do item → **Marca branca**: o logótipo do mercado aparece ao lado do nome. Fica guardada com o preço, por isso o mesmo produto nesse mercado volta a vir como marca branca. A página Preços mostra "marca branca" ao lado do preço.

### Página inicial: procurar, adicionar e total do carrinho

- **Procurar ou adicionar…:** mostra em que listas do grupo o item já está, em que mercado, e se já está no carrinho. Tocar num resultado (ou Enter com o nome exato) abre a lista já no item: a lista desliza até ele e destaca-o por uns segundos.
- **Adicionar:** escolhe-se o mercado, e o item vai para a lista desse mercado, para uma lista 🛒 ou para uma lista nova. Funciona sem rede se a lista já existir. Avisa se o item já estiver noutra lista.
- **No carrinho agora:** total dos itens riscados de todas as listas do grupo, com o valor de cada mercado. Os itens sem preço contam pela estimativa, e o total leva "~". Cada cartão de lista mostra também o seu total.
- **Dicas (botão "?" ao lado do avatar):** os gestos, prioritários, listas e mercados, finalizar, preços, grupos e família (`components/help/HelpSheet.js`). Ao mudar um gesto ou uma funcionalidade, atualize as dicas.
- **Na sacola:** tocar no total abre os itens riscados, por mercado, com o preço de cada um e a lista de onde vêm. Tocar num item abre a lista dele.

### Partilhar a lista

Em ⋯ → **Partilhar (WhatsApp…)**: no telemóvel abre o menu de partilha do sistema; no computador abre o WhatsApp Web. O botão ao lado copia o texto.
- O texto vem por secção, com os riscados em ~riscado~ (formatação do WhatsApp) e o total previsto.
- Código: `lib/shareList.js`.

### Preço por kg ou litro

Nos detalhes do item, quando se vende à unidade, há um campo opcional **Tamanho da embalagem** (g, kg, ml, L), e a app mostra o preço por kg ou L. A embalagem também fica guardada com o preço do mercado.
- O aviso "Há mais barato" e a página Preços comparam por kg/L quando as embalagens são diferentes. Ex.: 1 kg a 1,29 € é mais barato do que 500 g a 0,79 € (1,58 €/kg).
- Código: `lib/unitPrice.js` (frontend) = `price/PackSize.java` (backend).

### Orçamento mensal

Em Gastos → **Definir orçamento mensal**. Vale para toda a família.
- **Medidor:** mostra a percentagem gasta e quanto falta. Fica verde, depois "atenção" a partir dos 80%, e vermelho quando passa.
- **Aviso na página das listas:** aparece a partir dos 80%.
- **Ao finalizar uma compra:** mostra como fica o mês depois dela.
- **Gráfico dos últimos 6 meses:** tem a linha do orçamento; toque numa coluna para ver o valor.

### Modo sem rede

Pensado para o supermercado, onde o sinal costuma ser fraco:
- **Dados guardados no telemóvel** (`lib/swrCache.js`): a app abre logo com a última versão, sem rede ou enquanto o servidor grátis acorda, e atualiza quando ele responder.
- **Fila de alterações** (`lib/outbox.js`): riscar, adicionar, editar e apagar funcionam sem rede. Ficam guardadas no telemóvel, mesmo que a app feche, e são enviadas por ordem quando a ligação volta. Itens criados sem rede ficam esbatidos até chegarem ao servidor.
- **Service worker** (`public/sw.js`, só em produção): a app abre sem rede. As páginas das listas são guardadas ao abrir a página inicial.
- **Aviso no topo** (`components/layout/ConnectionStatus.js`): "Sem rede", "A enviar N alterações…" ou "A ligar ao servidor…".
- **Precisam de rede:** finalizar a compra, criar ou renomear listas e as opções da família. Sem rede aparece um aviso.
- **Terminar sessão** apaga do telemóvel os dados guardados e as alterações por enviar.

Ao mudar a lógica do `public/sw.js`, aumente `VERSION` nesse ficheiro.

### Responsável da família

- Quem cria a família é o **responsável**. Famílias antigas recebem um automaticamente no arranque (`family/FamilyOwnerSync.java`: o membro mais antigo com conta).
- Quem entra com o código (com conta ou só com o nome) fica **à espera de aprovação** e não vê as listas até o responsável aprovar.
- Em Família, o responsável vê **Pedidos para entrar** (Aprovar / Recusar), pode **remover** membros e **renomear a casa**. Há um contador no separador Família e um aviso na página das listas.
- A app confirma o estado da sessão a cada 15 s (`context/AuthContext.js`), por isso a aprovação ou a remoção chegam ao telemóvel da pessoa sem recarregar.
- Se o responsável sair da família, a função passa ao membro aprovado mais antigo com conta.

### Formas de entrar

1. **Utilizador e senha** — quem cria a família (em "Criar conta").
2. **Código da família + nome** — para os restantes membros, sem conta. O link `/entrar?codigo=XXXXXX` (botão "Convidar" na página Família) abre o login já com o código preenchido.
   - O mesmo nome (sem diferenciar maiúsculas/acentos) volta a entrar na mesma conta, em qualquer telemóvel.
   - Um nome que pertença a uma conta com senha é recusado, para não contornar a senha dessa pessoa.
   - Quem entra por código não pode "Sair da família" (não teria forma de voltar a entrar); usa "Terminar sessão".
   - O código funciona como a senha da família: partilhe-o só com quem confia.

### Como funciona a "previsão"

1. Na lista, anota o preço de um item (ex.: leite 0,89 €). O preço fica logo guardado para esse mercado: na casa (`price_record`), numa lista com "os nossos" preços, ou nos preços estimados (`reference_price`), se for um gestor numa lista com preços estimados.
2. Na próxima vez que adicionar "leite" nesse mercado, o item já vem a 0,89 €. Noutro mercado sem preço, aparece **~0,89 €** (estimativa).
3. Sem nenhum preço guardado para o produto, a estimativa é o **preço médio** nos supermercados (ver "Preços: estimados ou os nossos").
4. O "Previsto" da lista e o "No carrinho" só levam "~" quando incluem estimativas. O valor gravado ao finalizar continua a ser o dos preços anotados (ou o valor corrigido do talão).
5. Cada mercado mostra **"costuma gastar X"** = média das últimas 3 compras lá.

---

## Ideias para o futuro

- **Open Food Facts** (API gratuita): ler o código de barras com a câmara e preencher o nome do produto.
- **Tempo real com WebSocket/SSE** em vez de atualizar a cada 5 s.
- **Migrações com Flyway** antes de ir para produção (hoje o Hibernate cria as tabelas com `ddl-auto: update`).
