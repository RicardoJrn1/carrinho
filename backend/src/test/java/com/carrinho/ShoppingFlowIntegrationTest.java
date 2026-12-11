package com.carrinho;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:flowtest;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class ShoppingFlowIntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Test
    void fullShoppingFlow() throws Exception {
        String ana = register("ana");

        // Sem família ainda: as listas não estão disponíveis
        mvc.perform(auth(get("/api/lists"), ana)).andExpect(status().isConflict());

        JsonNode me = call(auth(post("/api/families"), ana), "{\"name\":\"Casa da Ana\"}", 200);
        long familyId = me.get("familyId").asLong();
        String inviteCode = call(auth(get("/api/families/me"), ana), null, 200).get("inviteCode").asText();

        // Mercados predefinidos
        JsonNode stores = call(auth(get("/api/stores"), ana), null, 200);
        long pingoDoce = findStore(stores, "Pingo Doce");
        long continente = findStore(stores, "Continente");
        for (JsonNode st : stores) {
            assert !st.get("name").asText().equals("Minipreço") : "Minipreço já não existe (passou a Auchan)";
        }

        // Lista com o logótipo de um mercado como ícone
        JsonNode pdList = call(auth(post("/api/lists"), ana),
                "{\"priceMode\":\"OWN\",\"name\":\"Pingo Doce\",\"storeId\":" + pingoDoce + "}", 201);
        assert pdList.get("storeId").asLong() == pingoDoce;
        JsonNode cleared = call(auth(patch("/api/lists/" + pdList.get("id").asLong()), ana),
                "{\"clearStore\":true,\"emoji\":\"🛒\"}", 200);
        assert !cleared.has("storeId") : "o ícone voltou ao genérico";

        // Lista com itens em mercados diferentes
        long listId = call(auth(post("/api/lists"), ana), "{\"priceMode\":\"OWN\",\"name\":\"Semana\"}", 201).get("id").asLong();
        long leite = call(auth(post("/api/lists/" + listId + "/items"), ana),
                "{\"name\":\"Leite\",\"quantity\":6,\"storeId\":" + pingoDoce + ",\"unitPrice\":0.89}", 201)
                .get("id").asLong();
        long pao = call(auth(post("/api/lists/" + listId + "/items"), ana),
                "{\"name\":\"Pão\",\"storeId\":" + pingoDoce + "}", 201).get("id").asLong();

        // Mudar o pão para o Continente e riscar o leite
        call(auth(patch("/api/items/" + pao), ana), "{\"storeId\":" + continente + "}", 200);
        call(auth(patch("/api/items/" + leite), ana), "{\"checked\":true}", 200);

        // Um segundo membro entra com o código e vê a mesma lista
        String rui = register("rui");
        JsonNode ruiMe = call(auth(post("/api/families/join"), rui), "{\"inviteCode\":\"" + inviteCode + "\"}", 200);
        assert ruiMe.get("familyId").asLong() == familyId;
        assert ruiMe.get("pending").asBoolean() : "fica à espera de aprovação";
        mvc.perform(auth(get("/api/lists/" + listId), rui)).andExpect(status().isForbidden());
        call(auth(post("/api/families/members/" + ruiMe.get("id").asLong() + "/approve"), ana), null, 200);
        call(auth(get("/api/lists/" + listId), rui), null, 200);

        // Finalizar no Pingo Doce: só o leite (riscado) entra na compra
        JsonNode trip = call(auth(post("/api/lists/" + listId + "/checkout"), rui),
                "{\"storeId\":" + pingoDoce + "}", 201);
        assert trip.get("total").decimalValue().compareTo(new java.math.BigDecimal("5.34")) == 0;
        assert trip.get("items").size() == 1;

        JsonNode list = call(auth(get("/api/lists/" + listId), ana), null, 200);
        assert list.get("items").size() == 1; // sobra o pão

        // Próxima vez: o leite vem já com o último preço do Pingo Doce
        JsonNode leite2 = call(auth(post("/api/lists/" + listId + "/items"), ana),
                "{\"name\":\"leite\",\"storeId\":" + pingoDoce + "}", 201);
        assert leite2.get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("0.89")) == 0;

        JsonNode stats = call(auth(get("/api/stats"), ana), null, 200);
        assert stats.get("stores").get(0).get("storeId").asLong() == pingoDoce;
        assert stats.get("stores").get(0).get("nextTripEstimate").decimalValue()
                .compareTo(new java.math.BigDecimal("5.34")) == 0;

        mvc.perform(auth(get("/api/prices").param("q", "LEITE"), ana))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Leite"));

        // Outra família não consegue ver esta lista
        String eva = register("eva");
        call(auth(post("/api/families"), eva), "{\"name\":\"Casa da Eva\"}", 200);
        mvc.perform(auth(get("/api/lists/" + listId), eva)).andExpect(status().isForbidden());

        // Sem token
        mvc.perform(get("/api/lists")).andExpect(status().isUnauthorized());
    }

    @Autowired
    com.carrinho.config.StoreSeeder storeSeeder;

    @Autowired
    com.carrinho.store.StoreRepository storeRepository;

    /** Bases de dados antigas ainda têm o Minipreço: tudo o que o usava passa para o Auchan. */
    @Test
    void retiredStoreIsMergedIntoReplacement() throws Exception {
        String carla = register("carla");
        call(auth(post("/api/families"), carla), "{\"name\":\"Casa da Carla\"}", 200);
        long auchan = findStore(call(auth(get("/api/stores"), carla), null, 200), "Auchan");

        long minipreco = storeRepository.save(new com.carrinho.store.Store("Minipreço", "#FBE3A8", null, 8, null)).getId();
        long listId = call(auth(post("/api/lists"), carla),
                "{\"priceMode\":\"OWN\",\"name\":\"Antiga\",\"storeId\":" + minipreco + "}", 201).get("id").asLong();
        call(auth(post("/api/lists/" + listId + "/items"), carla),
                "{\"name\":\"Arroz\",\"storeId\":" + minipreco + "}", 201);

        storeSeeder.run(null);

        JsonNode list = call(auth(get("/api/lists/" + listId), carla), null, 200);
        assert list.get("storeId").asLong() == auchan;
        assert list.get("items").get(0).get("storeId").asLong() == auchan;
        assert storeRepository.findById(minipreco).isEmpty();
    }

    /** Entrar com o código da família + nome: cria o membro, e o mesmo nome volta a entrar na mesma conta. */
    @Test
    void familyCodeLogin() throws Exception {
        String duarte = register("duarte");
        call(auth(post("/api/families"), duarte), "{\"name\":\"Casa Duarte\"}", 200);
        JsonNode family = call(auth(get("/api/families/me"), duarte), null, 200);
        String code = family.get("inviteCode").asText();

        // Primeira vez: cria a Maria já dentro da família (código em minúsculas também serve)
        JsonNode first = call(post("/api/auth/family"),
                "{\"inviteCode\":\"" + code.toLowerCase() + "\",\"name\":\"Maria\"}", 200);
        JsonNode maria = first.get("user");
        assert maria.get("familyId").asLong() == family.get("id").asLong();
        assert maria.get("familyLogin").asBoolean();
        assert !maria.has("username") : "membros por código não têm utilizador";
        String token = first.get("token").asText();
        assert maria.get("pending").asBoolean() : "fica à espera de aprovação";
        mvc.perform(auth(get("/api/lists"), token)).andExpect(status().isForbidden());
        call(auth(post("/api/families/members/" + maria.get("id").asLong() + "/approve"), duarte), null, 200);
        call(auth(get("/api/lists"), token), null, 200);

        // Noutro telemóvel: mesmo nome (maiúsculas/espaços diferentes) → mesma conta
        JsonNode again = call(post("/api/auth/family"),
                "{\"inviteCode\":\"" + code + "\",\"name\":\"  maria \"}", 200);
        assert again.get("user").get("id").asLong() == maria.get("id").asLong();

        // Nome de alguém que tem senha → recusado (não deixa contornar a senha)
        mvc.perform(post("/api/auth/family").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"inviteCode\":\"" + code + "\",\"name\":\"Duarte\"}"))
                .andExpect(status().isConflict());

        // Código errado
        mvc.perform(post("/api/auth/family").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"inviteCode\":\"ZZZZZZ\",\"name\":\"Maria\"}"))
                .andExpect(status().isNotFound());

        // A Maria aparece nos membros e não pode "sair" (ficaria sem forma de voltar a entrar)
        JsonNode members = call(auth(get("/api/families/me"), duarte), null, 200).get("members");
        assert members.size() == 2;
        mvc.perform(auth(post("/api/families/leave"), token)).andExpect(status().isBadRequest());
    }

    @Autowired
    com.carrinho.list.ListItemRepository itemRepository;

    @Autowired
    com.carrinho.list.StoreListSync storeListSync;

    /** Lista com um mercado escolhido: todos os itens ficam nesse mercado. */
    @Test
    void storeListKeepsAllItemsInItsStore() throws Exception {
        String eduarda = register("eduarda");
        call(auth(post("/api/families"), eduarda), "{\"name\":\"Casa Eduarda\"}", 200);
        JsonNode stores = call(auth(get("/api/stores"), eduarda), null, 200);
        long pingoDoce = findStore(stores, "Pingo Doce");
        long lidl = findStore(stores, "Lidl");

        // Começa como lista "sem preferência", com itens em mercados diferentes
        long listId = call(auth(post("/api/lists"), eduarda), "{\"priceMode\":\"OWN\",\"name\":\"Semana\"}", 201).get("id").asLong();
        long pao = call(auth(post("/api/lists/" + listId + "/items"), eduarda),
                "{\"name\":\"Pão\",\"storeId\":" + lidl + "}", 201).get("id").asLong();
        call(auth(post("/api/lists/" + listId + "/items"), eduarda), "{\"name\":\"Leite\"}", 201);

        // Passa a ser do Pingo Doce → todos os itens vão para o Pingo Doce
        JsonNode list = call(auth(patch("/api/lists/" + listId), eduarda), "{\"storeId\":" + pingoDoce + "}", 200);
        for (JsonNode item : list.get("items")) {
            assert item.get("storeId").asLong() == pingoDoce;
        }

        // Itens novos vão sempre para o Pingo Doce, mesmo que peçam outro mercado
        JsonNode novo = call(auth(post("/api/lists/" + listId + "/items"), eduarda),
                "{\"name\":\"Ovos\",\"storeId\":" + lidl + "}", 201);
        assert novo.get("storeId").asLong() == pingoDoce;

        // Não se pode mudar um item para outro mercado nem tirá-lo do mercado
        mvc.perform(auth(patch("/api/items/" + pao), eduarda).contentType(MediaType.APPLICATION_JSON)
                .content("{\"storeId\":" + lidl + "}")).andExpect(status().isBadRequest());
        mvc.perform(auth(patch("/api/items/" + pao), eduarda).contentType(MediaType.APPLICATION_JSON)
                .content("{\"clearStore\":true}")).andExpect(status().isBadRequest());

        // Voltando a "sem preferência", já se pode escolher o mercado de cada item
        call(auth(patch("/api/lists/" + listId), eduarda), "{\"clearStore\":true}", 200);
        JsonNode moved = call(auth(patch("/api/items/" + pao), eduarda), "{\"storeId\":" + lidl + "}", 200);
        assert moved.get("storeId").asLong() == lidl;

        // Listas antigas com itens "fora do sítio" são corrigidas no arranque
        call(auth(patch("/api/lists/" + listId), eduarda), "{\"storeId\":" + pingoDoce + "}", 200);
        var item = itemRepository.findById(pao).orElseThrow();
        item.setStore(storeRepository.findById(lidl).orElseThrow());
        itemRepository.save(item);
        storeListSync.run(null);
        for (JsonNode i : call(auth(get("/api/lists/" + listId), eduarda), null, 200).get("items")) {
            assert i.get("storeId").asLong() == pingoDoce;
        }
    }

    /** Resumo dos itens de todas as listas da família (para o aviso de item noutro mercado). */
    @Test
    void openItemsAcrossLists() throws Exception {
        String fabio = register("fabio");
        call(auth(post("/api/families"), fabio), "{\"name\":\"Casa Fabio\"}", 200);
        JsonNode stores = call(auth(get("/api/stores"), fabio), null, 200);
        long pingoDoce = findStore(stores, "Pingo Doce");
        long continente = findStore(stores, "Continente");

        long pd = call(auth(post("/api/lists"), fabio),
                "{\"priceMode\":\"OWN\",\"name\":\"Pingo Doce\",\"storeId\":" + pingoDoce + "}", 201).get("id").asLong();
        long co = call(auth(post("/api/lists"), fabio),
                "{\"priceMode\":\"OWN\",\"name\":\"Continente\",\"storeId\":" + continente + "}", 201).get("id").asLong();
        call(auth(post("/api/lists/" + pd + "/items"), fabio), "{\"name\":\"Arroz Agulha\"}", 201);
        call(auth(post("/api/lists/" + co + "/items"), fabio), "{\"name\":\"Leite\"}", 201);

        JsonNode open = call(auth(get("/api/items/open"), fabio), null, 200);
        assert open.size() == 2;
        JsonNode arroz = open.get(0);
        assert arroz.get("key").asText().equals("arroz agulha");
        assert arroz.get("listName").asText().equals("Pingo Doce");
        assert arroz.get("storeId").asLong() == pingoDoce;

        // Outra família não vê estes itens
        String gil = register("gil");
        call(auth(post("/api/families"), gil), "{\"name\":\"Casa Gil\"}", 200);
        assert call(auth(get("/api/items/open"), gil), null, 200).size() == 0;
    }

    /** Lista base: guardar uma lista e começar uma nova com os mesmos itens. */
    @Test
    void savedListIsReusedWhenCreatingNewList() throws Exception {
        String helena = register("helena");
        call(auth(post("/api/families"), helena), "{\"name\":\"Casa Helena\"}", 200);
        JsonNode stores = call(auth(get("/api/stores"), helena), null, 200);
        long pingoDoce = findStore(stores, "Pingo Doce");
        long lidl = findStore(stores, "Lidl");

        // Lista vazia não se guarda
        long vazia = call(auth(post("/api/lists"), helena), "{\"priceMode\":\"OWN\",\"name\":\"Vazia\"}", 201).get("id").asLong();
        mvc.perform(auth(post("/api/lists/" + vazia + "/save"), helena)).andExpect(status().isBadRequest());

        // Lista do Pingo Doce com 2 itens → guardar
        long pd = call(auth(post("/api/lists"), helena),
                "{\"priceMode\":\"OWN\",\"name\":\"Pingo Doce\",\"storeId\":" + pingoDoce + "}", 201).get("id").asLong();
        long arroz = call(auth(post("/api/lists/" + pd + "/items"), helena),
                "{\"name\":\"Arroz\",\"quantity\":2,\"unit\":\"kg\",\"unitPrice\":1.5}", 201).get("id").asLong();
        call(auth(post("/api/lists/" + pd + "/items"), helena), "{\"name\":\"Leite\",\"quantity\":6}", 201);
        call(auth(patch("/api/items/" + arroz), helena), "{\"checked\":true}", 200);
        JsonNode saved = call(auth(post("/api/lists/" + pd + "/save"), helena), null, 201);
        assert saved.get("itemCount").asInt() == 2;
        assert saved.get("storeId").asLong() == pingoDoce;

        // Guardar outra vez substitui (continua a haver uma só para o Pingo Doce)
        call(auth(post("/api/lists/" + pd + "/items"), helena), "{\"name\":\"Ovos\"}", 201);
        long savedId = call(auth(post("/api/lists/" + pd + "/save"), helena), null, 201).get("id").asLong();
        JsonNode all = call(auth(get("/api/saved-lists"), helena), null, 200);
        assert all.size() == 1 && all.get(0).get("itemCount").asInt() == 3;

        // Nova lista do Pingo Doce a partir da lista base: 3 itens por marcar, no Pingo Doce,
        // com o último preço guardado (só o arroz tinha preço)
        JsonNode nova = call(auth(post("/api/lists"), helena),
                "{\"priceMode\":\"OWN\",\"name\":\"Pingo Doce 2\",\"storeId\":" + pingoDoce + ",\"savedListId\":" + savedId + "}", 201);
        assert nova.get("itemCount").asInt() == 3;
        JsonNode items = call(auth(get("/api/lists/" + nova.get("id").asLong()), helena), null, 200).get("items");
        assert items.size() == 3;
        for (JsonNode i : items) {
            assert !i.get("checked").asBoolean();
            assert i.get("storeId").asLong() == pingoDoce;
            if (i.get("name").asText().equals("Arroz")) {
                assert i.get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("1.5")) == 0;
            } else {
                assert !i.has("unitPrice");
            }
        }

        // "Sem preferência": cada item mantém o seu mercado
        long semana = call(auth(post("/api/lists"), helena), "{\"priceMode\":\"OWN\",\"name\":\"Semana\"}", 201).get("id").asLong();
        call(auth(post("/api/lists/" + semana + "/items"), helena), "{\"name\":\"Pão\",\"storeId\":" + pingoDoce + "}", 201);
        call(auth(post("/api/lists/" + semana + "/items"), helena), "{\"name\":\"Bananas\",\"storeId\":" + lidl + "}", 201);
        long semanaSaved = call(auth(post("/api/lists/" + semana + "/save"), helena), null, 201).get("id").asLong();
        assert call(auth(get("/api/saved-lists"), helena), null, 200).size() == 2;
        long semana2 = call(auth(post("/api/lists"), helena),
                "{\"priceMode\":\"OWN\",\"name\":\"Semana 2\",\"savedListId\":" + semanaSaved + "}", 201).get("id").asLong();
        JsonNode semanaItems = call(auth(get("/api/lists/" + semana2), helena), null, 200).get("items");
        assert semanaItems.get(0).get("storeId").asLong() == pingoDoce;
        assert semanaItems.get(1).get("storeId").asLong() == lidl;

        // Outra família não pode usar esta lista base
        String igor = register("igor");
        call(auth(post("/api/families"), igor), "{\"name\":\"Casa Igor\"}", 200);
        mvc.perform(auth(post("/api/lists"), igor).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"X\",\"savedListId\":" + savedId + "}")).andExpect(status().isForbidden());
    }

    @Autowired
    com.carrinho.family.FamilyRepository familyRepository;

    @Autowired
    com.carrinho.family.FamilyOwnerSync familyOwnerSync;

    /** O responsável aprova, recusa e remove membros; os outros não podem. */
    @Test
    void ownerApprovesAndRemovesMembers() throws Exception {
        String joana = register("joana");
        call(auth(post("/api/families"), joana), "{\"name\":\"Casa Joana\"}", 200);
        JsonNode fam = call(auth(get("/api/families/me"), joana), null, 200);
        long joanaId = call(auth(get("/api/me"), joana), null, 200).get("id").asLong();
        assert fam.get("ownerId").asLong() == joanaId;
        String code = fam.get("inviteCode").asText();

        // Pedido com conta ("Tenho código") e pedido só com o nome
        String kiko = register("kiko");
        JsonNode kikoMe = call(auth(post("/api/families/join"), kiko), "{\"inviteCode\":\"" + code + "\"}", 200);
        long kikoId = kikoMe.get("id").asLong();
        assert kikoMe.get("pending").asBoolean();
        assert kikoMe.get("familyOwnerName").asText().equals("joana");
        mvc.perform(auth(get("/api/lists"), kiko)).andExpect(status().isForbidden());
        JsonNode lia = call(post("/api/auth/family"), "{\"inviteCode\":\"" + code + "\",\"name\":\"Lia\"}", 200);
        String liaToken = lia.get("token").asText();
        long liaId = lia.get("user").get("id").asLong();

        // A responsável vê os pedidos e aprova a Lia
        assert call(auth(get("/api/families/me"), joana), null, 200).get("members").size() == 3;
        call(auth(post("/api/families/members/" + liaId + "/approve"), joana), null, 200);
        call(auth(get("/api/lists"), liaToken), null, 200);

        // Quem não é responsável não aprova nem remove
        mvc.perform(auth(post("/api/families/members/" + kikoId + "/approve"), liaToken)).andExpect(status().isForbidden());
        mvc.perform(auth(delete("/api/families/members/" + kikoId), liaToken)).andExpect(status().isForbidden());

        // Recusar o pedido do Kiko e remover a Lia: perdem logo o acesso
        call(auth(delete("/api/families/members/" + kikoId), joana), null, 200);
        assert !call(auth(get("/api/me"), kiko), null, 200).has("familyId");
        call(auth(delete("/api/families/members/" + liaId), joana), null, 200);
        mvc.perform(auth(get("/api/lists"), liaToken)).andExpect(status().isConflict());

        // A responsável não se remove a si própria
        mvc.perform(auth(delete("/api/families/members/" + joanaId), joana)).andExpect(status().isBadRequest());

        // Se a responsável sair, a responsabilidade passa ao membro aprovado mais antigo com conta
        String miguel = register("miguel");
        long miguelId = call(auth(post("/api/families/join"), miguel), "{\"inviteCode\":\"" + code + "\"}", 200)
                .get("id").asLong();
        call(auth(post("/api/families/members/" + miguelId + "/approve"), joana), null, 200);
        call(auth(post("/api/families/leave"), joana), null, 200);
        assert call(auth(get("/api/families/me"), miguel), null, 200).get("ownerId").asLong() == miguelId;

        // Famílias antigas (sem responsável) recebem um no arranque
        var family = familyRepository.findById(fam.get("id").asLong()).orElseThrow();
        family.setOwner(null);
        familyRepository.save(family);
        familyOwnerSync.run(null);
        assert call(auth(get("/api/families/me"), miguel), null, 200).get("ownerId").asLong() == miguelId;
    }

    /** Só o responsável muda o nome da casa. */
    @Test
    void ownerRenamesFamily() throws Exception {
        String nuno = register("nuno");
        call(auth(post("/api/families"), nuno), "{\"name\":\"Casa Nuno\"}", 200);
        String code = call(auth(get("/api/families/me"), nuno), null, 200).get("inviteCode").asText();

        JsonNode renamed = call(auth(patch("/api/families/me"), nuno), "{\"name\":\"  Casa da Praia  \"}", 200);
        assert renamed.get("name").asText().equals("Casa da Praia");
        assert call(auth(get("/api/me"), nuno), null, 200).get("familyName").asText().equals("Casa da Praia");

        mvc.perform(auth(patch("/api/families/me"), nuno).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"   \"}")).andExpect(status().isBadRequest());

        // Um membro aprovado que não é responsável não pode
        JsonNode olga = call(post("/api/auth/family"), "{\"inviteCode\":\"" + code + "\",\"name\":\"Olga\"}", 200);
        call(auth(post("/api/families/members/" + olga.get("user").get("id").asLong() + "/approve"), nuno), null, 200);
        mvc.perform(auth(patch("/api/families/me"), olga.get("token").asText()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Outra\"}")).andExpect(status().isForbidden());
    }

    @Test
    void loginWithWrongPasswordFails() throws Exception {
        register("bia");

        // Utilizador repetido (mesmo com maiúsculas) e utilizador com espaços são recusados
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"Bia\",\"password\":\"segredo123\"}"))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"ana maria\",\"password\":\"segredo123\"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"bia\",\"password\":\"errada\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"BIA\",\"password\":\"segredo123\"}"))
                .andExpect(status().isOk());
    }

    /** O preço anotado num item fica a ser o preço do produto nesse mercado, até ser mudado. */
    @Test
    void itemPriceIsRememberedPerStore() throws Exception {
        String rita = register("rita");
        call(auth(post("/api/families"), rita), "{\"name\":\"Casa Rita\"}", 200);
        JsonNode stores = call(auth(get("/api/stores"), rita), null, 200);
        long pingoDoce = findStore(stores, "Pingo Doce");
        long continente = findStore(stores, "Continente");
        var p = (java.util.function.Function<JsonNode, java.math.BigDecimal>) n ->
                n.hasNonNull("unitPrice") ? n.get("unitPrice").decimalValue() : null;

        // Anota o preço do arroz no Pingo Doce (sem finalizar a compra)
        long l1 = call(auth(post("/api/lists"), rita), "{\"priceMode\":\"OWN\",\"name\":\"PD\",\"storeId\":" + pingoDoce + "}", 201)
                .get("id").asLong();
        long arroz = call(auth(post("/api/lists/" + l1 + "/items"), rita), "{\"name\":\"Arroz agulha\"}", 201)
                .get("id").asLong();
        call(auth(patch("/api/items/" + arroz), rita), "{\"unitPrice\":0.89}", 200);

        // Numa lista nova do Pingo Doce, o arroz já vem a 0,89 €
        long l2 = call(auth(post("/api/lists"), rita), "{\"priceMode\":\"OWN\",\"name\":\"PD 2\",\"storeId\":" + pingoDoce + "}", 201)
                .get("id").asLong();
        JsonNode again = call(auth(post("/api/lists/" + l2 + "/items"), rita), "{\"name\":\"arroz AGULHA\"}", 201);
        assert p.apply(again).compareTo(new java.math.BigDecimal("0.89")) == 0;

        // Corrigir o preço no mesmo dia substitui (não cria histórico a mais)
        call(auth(patch("/api/items/" + again.get("id").asLong()), rita), "{\"unitPrice\":0.95}", 200);
        JsonNode third = call(auth(post("/api/lists/" + l2 + "/items"), rita), "{\"name\":\"Arroz agulha\"}", 201);
        assert p.apply(third).compareTo(new java.math.BigDecimal("0.95")) == 0;

        // Noutro mercado não há preço ainda: só a estimativa (do Pingo Doce)
        long semana = call(auth(post("/api/lists"), rita), "{\"priceMode\":\"OWN\",\"name\":\"Semana\"}", 201).get("id").asLong();
        JsonNode noConti = call(auth(post("/api/lists/" + semana + "/items"), rita),
                "{\"name\":\"Arroz agulha\",\"storeId\":" + continente + "}", 201);
        assert p.apply(noConti) == null;
        assert noConti.get("estimatedUnitPrice").decimalValue().compareTo(new java.math.BigDecimal("0.95")) == 0;

        // Preço no Continente → a comparação mostra os dois mercados
        call(auth(patch("/api/items/" + noConti.get("id").asLong()), rita), "{\"unitPrice\":1.09}", 200);
        JsonNode prices = call(auth(get("/api/prices").param("q", "arroz agulha"), rita), null, 200);
        assert prices.get(0).get("prices").size() == 2;
        assert prices.get(0).get("cheapestStoreId").asLong() == pingoDoce;

        // Mudar o item para o Pingo Doce → passa a ter o preço do Pingo Doce
        JsonNode moved = call(auth(patch("/api/items/" + noConti.get("id").asLong()), rita),
                "{\"storeId\":" + pingoDoce + "}", 200);
        assert p.apply(moved).compareTo(new java.math.BigDecimal("0.95")) == 0;

        // Preço ao kg: o item novo vem com a unidade e o preço
        call(auth(post("/api/lists/" + l1 + "/items"), rita), "{\"name\":\"Bananas\",\"unit\":\"kg\",\"unitPrice\":1.29}", 201);
        JsonNode bananas = call(auth(post("/api/lists/" + l2 + "/items"), rita), "{\"name\":\"Bananas\"}", 201);
        assert bananas.get("unit").asText().equals("kg");
        assert p.apply(bananas).compareTo(new java.math.BigDecimal("1.29")) == 0;
    }

    /** Orçamento mensal, gastos por mês e desfazer uma compra finalizada. */
    @Test
    void budgetMonthsAndUndoCheckout() throws Exception {
        String sara = register("sara");
        call(auth(post("/api/families"), sara), "{\"name\":\"Casa Sara\"}", 200);
        long pingoDoce = findStore(call(auth(get("/api/stores"), sara), null, 200), "Pingo Doce");

        // Orçamento: definir, aparece na família e nas estatísticas; 0 tira
        JsonNode fam = call(auth(put("/api/families/me/budget"), sara), "{\"monthlyBudget\":400}", 200);
        assert fam.get("monthlyBudget").decimalValue().compareTo(new java.math.BigDecimal("400")) == 0;

        long listId = call(auth(post("/api/lists"), sara), "{\"priceMode\":\"OWN\",\"name\":\"PD\",\"storeId\":" + pingoDoce + "}", 201)
                .get("id").asLong();
        long leite = call(auth(post("/api/lists/" + listId + "/items"), sara),
                "{\"name\":\"Leite\",\"quantity\":2,\"unitPrice\":0.9}", 201).get("id").asLong();
        call(auth(patch("/api/items/" + leite), sara), "{\"checked\":true}", 200);
        long tripId = call(auth(post("/api/lists/" + listId + "/checkout"), sara),
                "{\"storeId\":" + pingoDoce + "}", 201).get("id").asLong();

        JsonNode stats = call(auth(get("/api/stats"), sara), null, 200);
        assert stats.get("monthlyBudget").decimalValue().compareTo(new java.math.BigDecimal("400")) == 0;
        JsonNode months = stats.get("months");
        assert months.size() == 6;
        JsonNode thisMonth = months.get(5);
        assert thisMonth.get("month").asText().equals(java.time.YearMonth.now(java.time.ZoneId.of("Europe/Lisbon")).toString());
        assert thisMonth.get("total").decimalValue().compareTo(new java.math.BigDecimal("1.80")) == 0;
        assert thisMonth.get("trips").asInt() == 1;
        assert months.get(0).get("total").decimalValue().signum() == 0;

        // Desfazer: o leite volta riscado (com preço) e a compra sai do histórico
        assert call(auth(get("/api/lists/" + listId), sara), null, 200).get("items").size() == 0;
        mvc.perform(auth(post("/api/trips/" + tripId + "/undo"), sara).contentType(MediaType.APPLICATION_JSON)
                .content("{\"listId\":" + listId + "}")).andExpect(status().isNoContent());
        JsonNode back = call(auth(get("/api/lists/" + listId), sara), null, 200).get("items");
        assert back.size() == 1;
        assert back.get(0).get("checked").asBoolean();
        assert back.get(0).get("quantity").decimalValue().compareTo(new java.math.BigDecimal("2")) == 0;
        assert back.get(0).get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("0.9")) == 0;
        assert call(auth(get("/api/trips"), sara), null, 200).size() == 0;
        assert call(auth(get("/api/stats"), sara), null, 200).get("spentThisMonth").decimalValue().signum() == 0;

        // Outra família não pode desfazer compras desta
        long trip2 = call(auth(post("/api/lists/" + listId + "/checkout"), sara),
                "{\"storeId\":" + pingoDoce + "}", 201).get("id").asLong();
        String tiago = register("tiago");
        call(auth(post("/api/families"), tiago), "{\"name\":\"Casa Tiago\"}", 200);
        long otherList = call(auth(post("/api/lists"), tiago), "{\"priceMode\":\"OWN\",\"name\":\"X\"}", 201).get("id").asLong();
        mvc.perform(auth(post("/api/trips/" + trip2 + "/undo"), tiago).contentType(MediaType.APPLICATION_JSON)
                .content("{\"listId\":" + otherList + "}")).andExpect(status().isForbidden());

        JsonNode cleared = call(auth(put("/api/families/me/budget"), sara), "{\"monthlyBudget\":0}", 200);
        assert !cleared.has("monthlyBudget");
    }

    /** Embalagens de tamanhos diferentes: o mais barato é o de menor preço por kg. */
    @Test
    void packSizeComparesPricePerKg() throws Exception {
        String vera = register("vera");
        call(auth(post("/api/families"), vera), "{\"name\":\"Casa Vera\"}", 200);
        JsonNode stores = call(auth(get("/api/stores"), vera), null, 200);
        long pingoDoce = findStore(stores, "Pingo Doce");
        long lidl = findStore(stores, "Lidl");
        long semana = call(auth(post("/api/lists"), vera), "{\"priceMode\":\"OWN\",\"name\":\"Semana\"}", 201).get("id").asLong();

        // Pingo Doce: 1 kg a 1,29 € · Lidl: 500 g a 0,79 € (mais barato por embalagem, mais caro por kg)
        call(auth(post("/api/lists/" + semana + "/items"), vera),
                "{\"name\":\"Massa\",\"storeId\":" + pingoDoce + ",\"unitPrice\":1.29,\"packSize\":1,\"packUnit\":\"kg\"}", 201);
        JsonNode lidlItem = call(auth(post("/api/lists/" + semana + "/items"), vera),
                "{\"name\":\"Massa\",\"storeId\":" + lidl + ",\"unitPrice\":0.79,\"packSize\":500,\"packUnit\":\"g\"}", 201);
        assert lidlItem.get("packSize").decimalValue().compareTo(new java.math.BigDecimal("500")) == 0;
        assert lidlItem.get("packUnit").asText().equals("g");

        JsonNode product = call(auth(get("/api/prices").param("q", "massa"), vera), null, 200).get(0);
        assert product.get("cheapestStoreId").asLong() == pingoDoce;
        for (JsonNode p : product.get("prices")) {
            assert p.get("baseUnit").asText().equals("kg");
            java.math.BigDecimal expected = p.get("storeId").asLong() == lidl ? new java.math.BigDecimal("1.58")
                    : new java.math.BigDecimal("1.29");
            assert p.get("pricePerBase").decimalValue().compareTo(expected) == 0;
        }

        // Item novo no Lidl vem com o preço e a embalagem guardados
        JsonNode again = call(auth(post("/api/lists/" + semana + "/items"), vera),
                "{\"name\":\"massa\",\"storeId\":" + lidl + "}", 201);
        assert again.get("packSize").decimalValue().compareTo(new java.math.BigDecimal("500")) == 0;

        // Tirar a embalagem; unidade inválida é recusada
        JsonNode noPack = call(auth(patch("/api/items/" + again.get("id").asLong()), vera), "{\"clearPack\":true}", 200);
        assert !noPack.has("packSize");
        mvc.perform(auth(patch("/api/items/" + again.get("id").asLong()), vera).contentType(MediaType.APPLICATION_JSON)
                .content("{\"packSize\":2,\"packUnit\":\"caixas\"}")).andExpect(status().isBadRequest());
    }

    /** Categoria lembrada por produto, marca branca, passar item de lista e novos mercados. */
    @Test
    void categoryStoreBrandMoveAndNewStores() throws Exception {
        String zeca = register("zeca");
        call(auth(post("/api/families"), zeca), "{\"name\":\"Casa Zé\"}", 200);
        JsonNode stores = call(auth(get("/api/stores"), zeca), null, 200);
        long pingoDoce = findStore(stores, "Pingo Doce");
        findStore(stores, "Normal");
        findStore(stores, "Homa");

        long pd = call(auth(post("/api/lists"), zeca), "{\"priceMode\":\"OWN\",\"name\":\"PD\",\"storeId\":" + pingoDoce + "}", 201)
                .get("id").asLong();
        long semana = call(auth(post("/api/lists"), zeca), "{\"priceMode\":\"OWN\",\"name\":\"Semana\"}", 201).get("id").asLong();

        // Categoria: mudar num item aplica-se aos iguais e fica lembrada para itens novos
        JsonNode a1 = call(auth(post("/api/lists/" + pd + "/items"), zeca), "{\"name\":\"Tostas\"}", 201);
        assert !a1.has("category") : "sem escolha, a app adivinha pelo nome";
        JsonNode a2 = call(auth(post("/api/lists/" + semana + "/items"), zeca), "{\"name\":\"tostas\"}", 201);
        call(auth(patch("/api/items/" + a1.get("id").asLong()), zeca), "{\"category\":\"doces\"}", 200);
        JsonNode open = call(auth(get("/api/items/open"), zeca), null, 200);
        for (JsonNode i : open) {
            if (i.get("key").asText().equals("tostas")) {
                assert i.get("category").asText().equals("doces") : "o item igual na outra lista também muda";
            }
        }
        JsonNode a3 = call(auth(post("/api/lists/" + pd + "/items"), zeca), "{\"name\":\"TOSTAS\"}", 201);
        assert a3.get("category").asText().equals("doces");
        mvc.perform(auth(patch("/api/items/" + a2.get("id").asLong()), zeca).contentType(MediaType.APPLICATION_JSON)
                .content("{\"category\":\"Doces & Snacks\"}")).andExpect(status().isBadRequest());
        call(auth(patch("/api/items/" + a2.get("id").asLong()), zeca), "{\"clearCategory\":true}", 200);
        assert !call(auth(post("/api/lists/" + pd + "/items"), zeca), "{\"name\":\"tostas\"}", 201).has("category");

        // Marca branca: fica com o preço e vem nos itens novos desse mercado
        JsonNode leite = call(auth(post("/api/lists/" + pd + "/items"), zeca),
                "{\"name\":\"Leite\",\"unitPrice\":0.69,\"storeBrand\":true}", 201);
        assert leite.get("storeBrand").asBoolean();
        JsonNode leite2 = call(auth(post("/api/lists/" + pd + "/items"), zeca), "{\"name\":\"leite\"}", 201);
        assert leite2.get("storeBrand").asBoolean() && leite2.get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("0.69")) == 0;
        JsonNode prices = call(auth(get("/api/prices").param("q", "leite"), zeca), null, 200);
        assert prices.get(0).get("prices").get(0).get("storeBrand").asBoolean();

        // "Sem preferência" comprado no Pingo Doce: passa para a lista do Pingo Doce, riscado
        JsonNode pao = call(auth(post("/api/lists/" + semana + "/items"), zeca), "{\"name\":\"Pão\",\"unitPrice\":0.15}", 201);
        assert !pao.has("storeId");
        JsonNode moved = call(auth(patch("/api/items/" + pao.get("id").asLong()), zeca),
                "{\"listId\":" + pd + ",\"checked\":true}", 200);
        assert moved.get("storeId").asLong() == pingoDoce && moved.get("checked").asBoolean();
        boolean inPd = false;
        for (JsonNode i : call(auth(get("/api/lists/" + pd), zeca), null, 200).get("items")) {
            inPd |= i.get("id").asLong() == pao.get("id").asLong();
        }
        assert inPd;
        for (JsonNode i : call(auth(get("/api/lists/" + semana), zeca), null, 200).get("items")) {
            assert i.get("id").asLong() != pao.get("id").asLong() : "saiu da lista de origem";
        }
        // O resumo dos itens abertos traz o preço (para o total do carrinho na página inicial)
        for (JsonNode i : call(auth(get("/api/items/open"), zeca), null, 200)) {
            if (i.get("id").asLong() == pao.get("id").asLong()) {
                assert i.get("lineTotal").decimalValue().compareTo(new java.math.BigDecimal("0.15")) == 0;
            }
        }
    }

    @Autowired
    com.carrinho.price.ReferencePriceRepository referencePrices;

    @Autowired
    com.carrinho.price.ReferencePriceSeeder referencePriceSeeder;

    /** Preços estimados: iguais para todos e só alterados por quem gere os preços; cada lista escolhe os que usa. */
    @Test
    void estimatedPricesAreOnlyChangedByManagers() throws Exception {
        String ricardo = register("ricardo");
        call(auth(post("/api/families"), ricardo), "{\"name\":\"Casa R\"}", 200);
        long pingo = findStore(call(auth(get("/api/stores"), ricardo), null, 200), "Pingo Doce");
        assert call(auth(get("/api/prices/settings"), ricardo), null, 200).get("manager").asBoolean();

        // Ricardo anota um preço numa lista com preços estimados (o predefinido): passa a ser o de todos
        long rl = call(auth(post("/api/lists"), ricardo), "{\"name\":\"PD\",\"storeId\":" + pingo + "}", 201)
                .get("id").asLong();
        assert call(auth(get("/api/lists/" + rl), ricardo), null, 200).get("priceMode").asText().equals("ESTIMATED");
        call(auth(post("/api/lists/" + rl + "/items"), ricardo), "{\"name\":\"Grão de bico\",\"unitPrice\":0.79}", 201);

        // Outra casa: a lista nova (preços estimados) já vem com o preço do Ricardo
        String lara = register("lara");
        call(auth(post("/api/families"), lara), "{\"name\":\"Casa L\"}", 200);
        JsonNode settings = call(auth(get("/api/prices/settings"), lara), null, 200);
        assert !settings.get("manager").asBoolean() && !settings.has("managers") : "os nomes dos administradores não são mostrados";
        long ll = call(auth(post("/api/lists"), lara), "{\"name\":\"PD\",\"storeId\":" + pingo + "}", 201)
                .get("id").asLong();
        JsonNode grao = call(auth(post("/api/lists/" + ll + "/items"), lara), "{\"name\":\"grão de bico\"}", 201);
        assert grao.get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("0.79")) == 0;

        // A Lara anota outro preço: fica só no item; o estimado não muda
        call(auth(patch("/api/items/" + grao.get("id").asLong()), lara), "{\"unitPrice\":0.99}", 200);
        JsonNode again = call(auth(post("/api/lists/" + ll + "/items"), lara), "{\"name\":\"Grão de bico\"}", 201);
        assert again.get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("0.79")) == 0;
        JsonNode estimated = call(auth(get("/api/prices").param("q", "grao").param("source", "estimated"), lara), null, 200);
        assert estimated.get(0).get("prices").get(0).get("unitPrice").decimalValue()
                .compareTo(new java.math.BigDecimal("0.79")) == 0;
        assert estimated.get(0).get("prices").get(0).get("estimated").asBoolean();

        // Lista com os preços da casa: usa o estimado enquanto a casa não tem preço e guarda os que a Lara anota
        long own = call(auth(post("/api/lists"), lara),
                "{\"name\":\"Minha\",\"storeId\":" + pingo + ",\"priceMode\":\"OWN\"}", 201).get("id").asLong();
        JsonNode mine = call(auth(post("/api/lists/" + own + "/items"), lara), "{\"name\":\"Grão de bico\"}", 201);
        assert mine.get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("0.79")) == 0;
        call(auth(patch("/api/items/" + mine.get("id").asLong()), lara), "{\"unitPrice\":0.99}", 200);
        JsonNode mine2 = call(auth(post("/api/lists/" + own + "/items"), lara), "{\"name\":\"grão de bico\"}", 201);
        assert mine2.get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("0.99")) == 0;
        JsonNode estimated2 = call(auth(post("/api/lists/" + ll + "/items"), lara), "{\"name\":\"grão de bico\"}", 201);
        assert estimated2.get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("0.79")) == 0;
        JsonNode mixed = call(auth(get("/api/prices").param("q", "grao").param("source", "mixed"), lara), null, 200);
        assert !mixed.get(0).get("prices").get(0).get("estimated").asBoolean() : "o da casa vem primeiro";

        // A lista pode mudar de preços
        call(auth(patch("/api/lists/" + own), lara), "{\"priceMode\":\"ESTIMATED\"}", 200);
        mvc.perform(auth(patch("/api/lists/" + own), lara).contentType(MediaType.APPLICATION_JSON)
                .content("{\"priceMode\":\"OUTRO\"}")).andExpect(status().isBadRequest());

        // Ainda sem preços estimados (ex.: logo depois de publicar): começa com os da casa de quem gere os preços
        long rOwn = call(auth(post("/api/lists"), ricardo),
                "{\"name\":\"Casa\",\"storeId\":" + pingo + ",\"priceMode\":\"OWN\"}", 201).get("id").asLong();
        call(auth(post("/api/lists/" + rOwn + "/items"), ricardo), "{\"name\":\"Feijão preto\",\"unitPrice\":1.10}", 201);
        referencePrices.deleteAll();
        referencePriceSeeder.run(null);
        JsonNode seeded = call(auth(get("/api/prices").param("q", "feijao preto").param("source", "estimated"), lara), null, 200);
        assert seeded.get(0).get("prices").get(0).get("unitPrice").decimalValue()
                .compareTo(new java.math.BigDecimal("1.10")) == 0;
    }

    @Autowired
    com.carrinho.list.ShoppingListRepository listRepository;

    @Autowired
    com.carrinho.group.ListGroupSync listGroupSync;

    /**
     * Grupos (pastas de listas, ex.: «Casa», «Viagem»): até 5, com nome que se muda; cada um separado
     * (o item comprado vai para a lista do mercado do mesmo grupo, listas base por grupo); as compras dizem o grupo.
     */
    @Test
    void groupsKeepListsSeparate() throws Exception {
        String gil = register("gilberto");
        call(auth(post("/api/families"), gil), "{\"name\":\"Casa G\"}", 200);
        long merc = findStore(call(auth(get("/api/stores"), gil), null, 200), "Mercadona");

        // Há sempre um grupo: o primeiro chama-se «Casa»
        JsonNode groups = call(auth(get("/api/groups"), gil), null, 200);
        assert groups.size() == 1 && groups.get(0).get("name").asText().equals("Casa");
        long casa = groups.get(0).get("id").asLong();

        // Até 5 grupos
        long viagem = call(auth(post("/api/groups"), gil), "{\"name\":\"Viagem\"}", 201).get("id").asLong();
        long g3 = call(auth(post("/api/groups"), gil), "{\"name\":\"G3\"}", 201).get("id").asLong();
        call(auth(post("/api/groups"), gil), "{\"name\":\"G4\"}", 201);
        call(auth(post("/api/groups"), gil), "{\"name\":\"G5\"}", 201);
        mvc.perform(auth(post("/api/groups"), gil).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"G6\"}")).andExpect(status().isBadRequest());
        call(auth(delete("/api/groups/" + g3), gil), null, 204);
        assert call(auth(get("/api/groups"), gil), null, 200).size() == 4;

        // Mudar o nome
        assert call(auth(patch("/api/groups/" + viagem), gil), "{\"name\":\"Viagem Algarve\"}", 200)
                .get("name").asText().equals("Viagem Algarve");

        // Listas em cada grupo (sem groupId vai para o primeiro, a «Casa»)
        long viagemMerc = call(auth(post("/api/lists"), gil),
                "{\"name\":\"Mercadona\",\"storeId\":" + merc + ",\"groupId\":" + viagem + "}", 201).get("id").asLong();
        long viagemGeral = call(auth(post("/api/lists"), gil), "{\"name\":\"Geral\",\"groupId\":" + viagem + "}", 201)
                .get("id").asLong();
        JsonNode casaMercDto = call(auth(post("/api/lists"), gil), "{\"name\":\"Mercadona\",\"storeId\":" + merc + "}", 201);
        long casaMerc = casaMercDto.get("id").asLong();
        assert casaMercDto.get("groupId").asLong() == casa;
        assert call(auth(get("/api/lists/" + viagemGeral), gil), null, 200).get("groupId").asLong() == viagem;

        // Comprado no Mercadona, na lista geral da Viagem: vai para o Mercadona da Viagem
        // (mesmo havendo uma lista do Mercadona mais recente na Casa)
        long protetor = call(auth(post("/api/lists/" + viagemGeral + "/items"), gil),
                "{\"name\":\"Protetor solar\",\"storeId\":" + merc + "}", 201).get("id").asLong();
        call(auth(patch("/api/items/" + protetor), gil), "{\"checked\":true}", 200);
        assert hasItem(viagemMerc, protetor, gil) && !hasItem(casaMerc, protetor, gil);

        // O resumo de itens diz o grupo de cada um
        for (JsonNode i : call(auth(get("/api/items/open"), gil), null, 200)) {
            if (i.get("id").asLong() == protetor) {
                assert i.get("groupId").asLong() == viagem;
            }
        }

        // Listas base: uma por grupo e mercado
        long leite = call(auth(post("/api/lists/" + casaMerc + "/items"), gil), "{\"name\":\"Leite\"}", 201)
                .get("id").asLong();
        JsonNode casaBase = call(auth(post("/api/lists/" + casaMerc + "/save"), gil), null, 201);
        JsonNode viagemBase = call(auth(post("/api/lists/" + viagemMerc + "/save"), gil), null, 201);
        assert casaBase.get("groupId").asLong() == casa && viagemBase.get("groupId").asLong() == viagem;
        call(auth(patch("/api/items/" + leite), gil), "{\"quantity\":2}", 200);
        call(auth(post("/api/lists/" + casaMerc + "/save"), gil), null, 201); // substitui a da Casa
        assert call(auth(get("/api/saved-lists"), gil), null, 200).size() == 2;

        // A compra fica com o grupo
        JsonNode trip = call(auth(post("/api/lists/" + viagemMerc + "/checkout"), gil), "{\"storeId\":" + merc + "}", 201);
        assert trip.get("groupId").asLong() == viagem;

        // Um grupo com listas não se apaga; mudando-as de grupo, já se apaga
        mvc.perform(auth(delete("/api/groups/" + viagem), gil)).andExpect(status().isBadRequest());
        // Como o «Editar lista» envia: nome, mercado, preços e grupo juntos (tudo tem de ficar guardado)
        call(auth(patch("/api/lists/" + viagemMerc), gil),
                "{\"name\":\"Mercadona\",\"storeId\":" + merc + ",\"priceMode\":\"OWN\",\"groupId\":" + casa + "}", 200);
        call(auth(delete("/api/lists/" + viagemGeral), gil), null, 204);
        call(auth(delete("/api/groups/" + viagem), gil), null, 204);
        JsonNode moved = call(auth(get("/api/lists/" + viagemMerc), gil), null, 200);
        assert moved.get("groupId").asLong() == casa && moved.get("priceMode").asText().equals("OWN") : moved;
        JsonNode bases = call(auth(get("/api/saved-lists"), gil), null, 200);
        assert bases.size() == 1 && bases.get(0).get("groupId").asLong() == casa : "a lista base da Viagem sai com o grupo";
        assert !call(auth(get("/api/trips"), gil), null, 200).get(0).has("groupId") : "a compra fica, sem grupo";

        // Tem de ficar pelo menos um grupo
        for (JsonNode g : call(auth(get("/api/groups"), gil), null, 200)) {
            if (g.get("id").asLong() != casa) {
                call(auth(delete("/api/groups/" + g.get("id").asLong()), gil), null, 204);
            }
        }
        mvc.perform(auth(delete("/api/groups/" + casa), gil)).andExpect(status().isBadRequest());

        // Listas de antes dos grupos passam para o primeiro grupo no arranque
        var legacy = listRepository.findById(casaMerc).orElseThrow();
        legacy.setListGroup(null);
        listRepository.save(legacy);
        listGroupSync.run(null);
        assert call(auth(get("/api/lists/" + casaMerc), gil), null, 200).get("groupId").asLong() == casa;

        // Outra família não mexe nos grupos desta
        String hugo = register("hugo");
        call(auth(post("/api/families"), hugo), "{\"name\":\"Casa H\"}", 200);
        mvc.perform(auth(patch("/api/groups/" + casa), hugo).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"x\"}")).andExpect(status().isForbidden());
        mvc.perform(auth(delete("/api/groups/" + casa), hugo)).andExpect(status().isForbidden());
        mvc.perform(auth(post("/api/lists"), hugo).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"X\",\"groupId\":" + casa + "}")).andExpect(status().isForbidden());
    }

    /** Finalizar com o valor do talão (diferente da soma) e com doação; corrigir depois no histórico. */
    @Test
    void checkoutWithCorrectedAmountAndDonation() throws Exception {
        String dora = register("dora");
        call(auth(post("/api/families"), dora), "{\"name\":\"Casa D\"}", 200);
        long pingo = findStore(call(auth(get("/api/stores"), dora), null, 200), "Pingo Doce");
        long pd = call(auth(post("/api/lists"), dora),
                "{\"priceMode\":\"OWN\",\"name\":\"PD\",\"storeId\":" + pingo + "}", 201).get("id").asLong();
        long leite = call(auth(post("/api/lists/" + pd + "/items"), dora),
                "{\"name\":\"Leite\",\"quantity\":2,\"unitPrice\":1.00}", 201).get("id").asLong();
        call(auth(patch("/api/items/" + leite), dora), "{\"checked\":true}", 200);

        JsonNode trip = call(auth(post("/api/lists/" + pd + "/checkout"), dora),
                "{\"storeId\":" + pingo + ",\"amount\":1.95,\"donation\":1}", 201);
        assert trip.get("total").decimalValue().compareTo(new java.math.BigDecimal("2.95")) == 0;
        assert trip.get("amount").decimalValue().compareTo(new java.math.BigDecimal("1.95")) == 0;
        assert trip.get("itemsTotal").decimalValue().compareTo(new java.math.BigDecimal("2.00")) == 0;
        assert trip.get("donation").decimalValue().compareTo(java.math.BigDecimal.ONE) == 0;
        assert call(auth(get("/api/stats"), dora), null, 200).get("spentThisMonth").decimalValue()
                .compareTo(new java.math.BigDecimal("2.95")) == 0;

        long tripId = trip.get("id").asLong();
        JsonNode noGift = call(auth(patch("/api/trips/" + tripId), dora), "{\"donation\":0}", 200);
        assert noGift.get("total").decimalValue().compareTo(new java.math.BigDecimal("1.95")) == 0 && !noGift.has("donation");
        JsonNode fixed = call(auth(patch("/api/trips/" + tripId), dora), "{\"amount\":2.10,\"donation\":2}", 200);
        assert fixed.get("total").decimalValue().compareTo(new java.math.BigDecimal("4.10")) == 0;
        assert call(auth(get("/api/trips"), dora), null, 200).get(0).get("donation").decimalValue()
                .compareTo(new java.math.BigDecimal("2")) == 0;
        mvc.perform(auth(patch("/api/trips/" + tripId), dora).contentType(MediaType.APPLICATION_JSON)
                .content("{\"amount\":-1}")).andExpect(status().isBadRequest());

        // Sem valor corrigido: vale a soma dos itens
        long pao = call(auth(post("/api/lists/" + pd + "/items"), dora), "{\"name\":\"Pão\",\"unitPrice\":0.5}", 201)
                .get("id").asLong();
        call(auth(patch("/api/items/" + pao), dora), "{\"checked\":true}", 200);
        JsonNode plain = call(auth(post("/api/lists/" + pd + "/checkout"), dora), "{\"storeId\":" + pingo + "}", 201);
        assert plain.get("total").decimalValue().compareTo(new java.math.BigDecimal("0.50")) == 0 && !plain.has("donation");
    }

    /** Um item da lista "sem preferência" comprado num mercado passa para a lista desse mercado. */
    @Test
    void boughtItemOfGeneralListMovesToStoreList() throws Exception {
        String bia = register("beatriz");
        call(auth(post("/api/families"), bia), "{\"name\":\"Casa B\"}", 200);
        JsonNode stores = call(auth(get("/api/stores"), bia), null, 200);
        long mercadona = findStore(stores, "Mercadona");
        long lidl = findStore(stores, "Lidl");
        long merc = call(auth(post("/api/lists"), bia), "{\"name\":\"Mercadona\",\"storeId\":" + mercadona + "}", 201)
                .get("id").asLong();
        long geral = call(auth(post("/api/lists"), bia), "{\"name\":\"Geral\"}", 201).get("id").asLong();

        // Riscado sem mercado: fica na lista geral
        long azeite = call(auth(post("/api/lists/" + geral + "/items"), bia), "{\"name\":\"Azeite\",\"unitPrice\":4.5}", 201)
                .get("id").asLong();
        call(auth(patch("/api/items/" + azeite), bia), "{\"checked\":true}", 200);
        assert hasItem(geral, azeite, bia);

        // "Comprei no Mercadona": passa para a lista do Mercadona, riscado e com o preço
        call(auth(patch("/api/items/" + azeite), bia), "{\"storeId\":" + mercadona + "}", 200);
        assert !hasItem(geral, azeite, bia) && hasItem(merc, azeite, bia);
        for (JsonNode i : call(auth(get("/api/lists/" + merc), bia), null, 200).get("items")) {
            if (i.get("id").asLong() == azeite) {
                assert i.get("checked").asBoolean();
                assert i.get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("4.5")) == 0;
            }
        }

        // Já com o mercado escolhido: ao riscar, passa
        long sal = call(auth(post("/api/lists/" + geral + "/items"), bia), "{\"name\":\"Sal\",\"storeId\":" + mercadona + "}", 201)
                .get("id").asLong();
        assert hasItem(geral, sal, bia) : "por comprar, fica na lista geral";
        call(auth(patch("/api/items/" + sal), bia), "{\"checked\":true}", 200);
        assert hasItem(merc, sal, bia);

        // Sem lista desse mercado: fica onde está
        long pilhas = call(auth(post("/api/lists/" + geral + "/items"), bia), "{\"name\":\"Pilhas\",\"storeId\":" + lidl + "}", 201)
                .get("id").asLong();
        call(auth(patch("/api/items/" + pilhas), bia), "{\"checked\":true}", 200);
        assert hasItem(geral, pilhas, bia);
    }

    private boolean hasItem(long listId, long itemId, String token) throws Exception {
        for (JsonNode i : call(auth(get("/api/lists/" + listId), token), null, 200).get("items")) {
            if (i.get("id").asLong() == itemId) {
                return true;
            }
        }
        return false;
    }

    // ---------- utilitários ----------

    /** Administração: só os administradores (PRICE_ADMINS) veem os números da app; os outros recebem 403. */
    @Test
    void adminStatsOnlyForAdmins() throws Exception {
        String fabricio = registerOrLogin("fabricio");
        String nuno = register("nuno.stats");
        mvc.perform(auth(get("/api/admin/stats"), nuno)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/stats")).andExpect(status().isUnauthorized());

        JsonNode before = call(auth(get("/api/admin/stats"), fabricio), null, 200);
        assert before.get("users").asLong() == before.get("accountUsers").asLong() + before.get("codeUsers").asLong();

        // Uma família nova com um membro só com código e uma compra
        call(auth(post("/api/families"), nuno), "{\"name\":\"Casa N\"}", 200);
        String code = call(auth(get("/api/families/me"), nuno), null, 200).get("inviteCode").asText();
        call(post("/api/auth/family"), "{\"inviteCode\":\"" + code + "\",\"name\":\"Tia\"}", 200);
        long store = findStore(call(auth(get("/api/stores"), nuno), null, 200), "Lidl");
        long list = call(auth(post("/api/lists"), nuno), "{\"name\":\"Lidl\",\"storeId\":" + store + "}", 201).get("id").asLong();
        long item = call(auth(post("/api/lists/" + list + "/items"), nuno), "{\"name\":\"Pão\",\"unitPrice\":1}", 201)
                .get("id").asLong();
        call(auth(patch("/api/items/" + item), nuno), "{\"checked\":true}", 200);
        call(auth(post("/api/lists/" + list + "/checkout"), nuno), "{\"storeId\":" + store + "}", 201);

        JsonNode after = call(auth(get("/api/admin/stats"), fabricio), null, 200);
        assert after.get("users").asLong() == before.get("users").asLong() + 1 : after;
        assert after.get("codeUsers").asLong() == before.get("codeUsers").asLong() + 1 : after;
        assert after.get("pendingUsers").asLong() == before.get("pendingUsers").asLong() + 1 : "quem entra por código espera aprovação";
        assert after.get("families").asLong() == before.get("families").asLong() + 1 : after;
        assert after.get("trips30d").asLong() == before.get("trips30d").asLong() + 1 : after;
        assert after.get("activeFamilies30d").asLong() >= 1 && after.get("newUsers7d").asLong() >= 2 : after;
    }

    @Test
    void adminImportsReceiptPricesAndTypicalPricesFillTheGaps() throws Exception {
        String admin = registerOrLogin("fabricio");
        String sara = register("sara.import");
        call(auth(post("/api/families"), sara), "{\"name\":\"Casa S\"}", 200);
        long pd = findStore(call(auth(get("/api/stores"), sara), null, 200), "Pingo Doce");

        // Só administradores importam
        String receipt = "{\"storeId\":" + pd + ",\"items\":["
                + "{\"name\":\"Arroz basmati importado\",\"unitPrice\":1.89,\"unit\":\"un\",\"packSize\":1,\"packUnit\":\"kg\",\"storeBrand\":true},"
                + "{\"name\":\"Coxas de frango importadas\",\"unitPrice\":5.99,\"unit\":\"kg\"}]}";
        call(auth(post("/api/admin/prices"), sara), receipt, 403);
        JsonNode first = call(auth(post("/api/admin/prices"), admin), receipt, 200);
        assert first.get("created").asInt() == 2 && first.get("updated").asInt() == 0 : first;
        JsonNode again = call(auth(post("/api/admin/prices"), admin), receipt.replace("1.89", "1.99"), 200);
        assert again.get("created").asInt() == 0 && again.get("updated").asInt() == 2 : again;
        call(auth(post("/api/admin/prices"), admin),
                "{\"storeId\":" + pd + ",\"items\":[{\"name\":\"X\",\"unitPrice\":0}]}", 400);

        JsonNode prices = call(auth(get("/api/prices").param("q", "basmati importado").param("source", "estimated"), sara), null, 200);
        JsonNode basmati = prices.get(0).get("prices").get(0);
        assert basmati.get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("1.99")) == 0 : prices;
        assert basmati.get("storeBrand").asBoolean() && basmati.get("estimated").asBoolean() : prices;

        // Sem nenhum preço guardado: preço médio (typical-prices.csv), marcado como tal
        long list = call(auth(post("/api/lists"), sara), "{\"name\":\"PD\",\"storeId\":" + pd + "}", 201).get("id").asLong();
        JsonNode lentilhas = call(auth(post("/api/lists/" + list + "/items"), sara), "{\"name\":\"Lentilhas\"}", 201);
        assert lentilhas.path("unitPrice").isMissingNode() || lentilhas.path("unitPrice").isNull() : lentilhas;
        assert lentilhas.get("estimatedUnitPrice").decimalValue().compareTo(new java.math.BigDecimal("1.29")) == 0 : lentilhas;
        assert lentilhas.get("estimateTypical").asBoolean() : lentilhas;
        // O resumo de itens abertos (total do carrinho no início) traz a mesma estimativa
        boolean openHasEstimate = false;
        for (JsonNode i : call(auth(get("/api/items/open"), sara), null, 200)) {
            openHasEstimate |= i.get("name").asText().equals("Lentilhas") && i.get("estimateTypical").asBoolean()
                    && i.get("estimatedUnitPrice").decimalValue().compareTo(new java.math.BigDecimal("1.29")) == 0;
        }
        assert openHasEstimate : "itens abertos com a estimativa";
        // Preço ao kg não serve para um item à unidade
        JsonNode bananas = call(auth(post("/api/lists/" + list + "/items"), sara), "{\"name\":\"Bananas\",\"unit\":\"un\"}", 201);
        assert !bananas.path("estimateTypical").asBoolean() : bananas;

        // O administrador anota um preço: passa a valer esse (continua estimado, já não é o médio)
        call(auth(post("/api/admin/prices"), admin),
                "{\"storeId\":" + pd + ",\"items\":[{\"name\":\"Lentilhas\",\"unitPrice\":1.15,\"unit\":\"un\"}]}", 200);
        JsonNode detail = call(auth(get("/api/lists/" + list), sara), null, 200);
        JsonNode updated = null;
        for (JsonNode i : detail.get("items")) {
            if (i.get("name").asText().equals("Lentilhas")) {
                updated = i;
            }
        }
        assert updated != null && !updated.get("estimateTypical").asBoolean() : detail;
        assert updated.get("estimatedUnitPrice").decimalValue().compareTo(new java.math.BigDecimal("1.15")) == 0 : updated;
    }

    @Test
    void priorityItems() throws Exception {
        String tomas = register("tomas.prio");
        call(auth(post("/api/families"), tomas), "{\"name\":\"Casa T\"}", 200);
        long list = call(auth(post("/api/lists"), tomas), "{\"name\":\"Semana\"}", 201).get("id").asLong();
        long item = call(auth(post("/api/lists/" + list + "/items"), tomas), "{\"name\":\"Leite\"}", 201).get("id").asLong();
        JsonNode marked = call(auth(patch("/api/items/" + item), tomas), "{\"priority\":true}", 200);
        assert marked.get("priority").asBoolean() && !marked.get("checked").asBoolean() : marked;
        boolean inOpen = false;
        for (JsonNode i : call(auth(get("/api/items/open"), tomas), null, 200)) {
            inOpen |= i.get("id").asLong() == item && i.get("priority").asBoolean();
        }
        assert inOpen : "o resumo de itens abertos traz a prioridade";
        JsonNode created = call(auth(post("/api/lists/" + list + "/items"), tomas), "{\"name\":\"Pão\",\"priority\":true}", 201);
        assert created.get("priority").asBoolean() : created;
        assert !call(auth(patch("/api/items/" + item), tomas), "{\"priority\":false}", 200).get("priority").asBoolean();
    }

    /** Utilizadores fixos (ex.: administradores) podem já existir: a base de dados é partilhada entre testes. */
    private String registerOrLogin(String username) throws Exception {
        String body = "{\"username\":\"" + username + "\",\"password\":\"segredo123\"}";
        var result = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body)).andReturn();
        if (result.getResponse().getStatus() == 201) {
            return json.readTree(result.getResponse().getContentAsString()).get("token").asText();
        }
        return call(post("/api/auth/login"), body, 200).get("token").asText();
    }

    private String register(String username) throws Exception {
        String body = "{\"username\":\"" + username + "\",\"password\":\"segredo123\"}";
        return call(post("/api/auth/register"), body, 201).get("token").asText();
    }

    private static MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder req, String token) {
        return req.header("Authorization", "Bearer " + token);
    }

    private JsonNode call(MockHttpServletRequestBuilder req, String body, int expectedStatus) throws Exception {
        if (body != null) {
            req.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        String response = mvc.perform(req)
                .andExpect(status().is(expectedStatus))
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        return response.isEmpty() ? null : json.readTree(response);
    }

    private static long findStore(JsonNode stores, String name) {
        for (JsonNode s : stores) {
            if (s.get("name").asText().equals(name)) {
                return s.get("id").asLong();
            }
        }
        throw new AssertionError("Mercado não encontrado: " + name);
    }
}
