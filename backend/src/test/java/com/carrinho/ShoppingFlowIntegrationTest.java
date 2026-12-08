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
                "{\"name\":\"Pingo Doce\",\"storeId\":" + pingoDoce + "}", 201);
        assert pdList.get("storeId").asLong() == pingoDoce;
        JsonNode cleared = call(auth(patch("/api/lists/" + pdList.get("id").asLong()), ana),
                "{\"clearStore\":true,\"emoji\":\"🛒\"}", 200);
        assert !cleared.has("storeId") : "o ícone voltou ao genérico";

        // Lista com itens em mercados diferentes
        long listId = call(auth(post("/api/lists"), ana), "{\"name\":\"Semana\"}", 201).get("id").asLong();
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
                "{\"name\":\"Antiga\",\"storeId\":" + minipreco + "}", 201).get("id").asLong();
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
        long listId = call(auth(post("/api/lists"), eduarda), "{\"name\":\"Semana\"}", 201).get("id").asLong();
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
                "{\"name\":\"Pingo Doce\",\"storeId\":" + pingoDoce + "}", 201).get("id").asLong();
        long co = call(auth(post("/api/lists"), fabio),
                "{\"name\":\"Continente\",\"storeId\":" + continente + "}", 201).get("id").asLong();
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
        long vazia = call(auth(post("/api/lists"), helena), "{\"name\":\"Vazia\"}", 201).get("id").asLong();
        mvc.perform(auth(post("/api/lists/" + vazia + "/save"), helena)).andExpect(status().isBadRequest());

        // Lista do Pingo Doce com 2 itens → guardar
        long pd = call(auth(post("/api/lists"), helena),
                "{\"name\":\"Pingo Doce\",\"storeId\":" + pingoDoce + "}", 201).get("id").asLong();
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
                "{\"name\":\"Pingo Doce 2\",\"storeId\":" + pingoDoce + ",\"savedListId\":" + savedId + "}", 201);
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
        long semana = call(auth(post("/api/lists"), helena), "{\"name\":\"Semana\"}", 201).get("id").asLong();
        call(auth(post("/api/lists/" + semana + "/items"), helena), "{\"name\":\"Pão\",\"storeId\":" + pingoDoce + "}", 201);
        call(auth(post("/api/lists/" + semana + "/items"), helena), "{\"name\":\"Bananas\",\"storeId\":" + lidl + "}", 201);
        long semanaSaved = call(auth(post("/api/lists/" + semana + "/save"), helena), null, 201).get("id").asLong();
        assert call(auth(get("/api/saved-lists"), helena), null, 200).size() == 2;
        long semana2 = call(auth(post("/api/lists"), helena),
                "{\"name\":\"Semana 2\",\"savedListId\":" + semanaSaved + "}", 201).get("id").asLong();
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
        long l1 = call(auth(post("/api/lists"), rita), "{\"name\":\"PD\",\"storeId\":" + pingoDoce + "}", 201)
                .get("id").asLong();
        long arroz = call(auth(post("/api/lists/" + l1 + "/items"), rita), "{\"name\":\"Arroz agulha\"}", 201)
                .get("id").asLong();
        call(auth(patch("/api/items/" + arroz), rita), "{\"unitPrice\":0.89}", 200);

        // Numa lista nova do Pingo Doce, o arroz já vem a 0,89 €
        long l2 = call(auth(post("/api/lists"), rita), "{\"name\":\"PD 2\",\"storeId\":" + pingoDoce + "}", 201)
                .get("id").asLong();
        JsonNode again = call(auth(post("/api/lists/" + l2 + "/items"), rita), "{\"name\":\"arroz AGULHA\"}", 201);
        assert p.apply(again).compareTo(new java.math.BigDecimal("0.89")) == 0;

        // Corrigir o preço no mesmo dia substitui (não cria histórico a mais)
        call(auth(patch("/api/items/" + again.get("id").asLong()), rita), "{\"unitPrice\":0.95}", 200);
        JsonNode third = call(auth(post("/api/lists/" + l2 + "/items"), rita), "{\"name\":\"Arroz agulha\"}", 201);
        assert p.apply(third).compareTo(new java.math.BigDecimal("0.95")) == 0;

        // Noutro mercado não há preço ainda: só a estimativa (do Pingo Doce)
        long semana = call(auth(post("/api/lists"), rita), "{\"name\":\"Semana\"}", 201).get("id").asLong();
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

        long listId = call(auth(post("/api/lists"), sara), "{\"name\":\"PD\",\"storeId\":" + pingoDoce + "}", 201)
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
        long otherList = call(auth(post("/api/lists"), tiago), "{\"name\":\"X\"}", 201).get("id").asLong();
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
        long semana = call(auth(post("/api/lists"), vera), "{\"name\":\"Semana\"}", 201).get("id").asLong();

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

        long pd = call(auth(post("/api/lists"), zeca), "{\"name\":\"PD\",\"storeId\":" + pingoDoce + "}", 201)
                .get("id").asLong();
        long semana = call(auth(post("/api/lists"), zeca), "{\"name\":\"Semana\"}", 201).get("id").asLong();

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

    // ---------- utilitários ----------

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
