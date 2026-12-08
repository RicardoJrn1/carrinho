package com.carrinho.config;

import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.store.Store;
import com.carrinho.store.StoreRepository;

import jakarta.persistence.EntityManager;

/**
 * Mantém os mercados predefinidos sincronizados em cada arranque (também em bases de dados já existentes):
 *  - cria os que faltam da lista {@link #DEFAULTS};
 *  - retira mercados que deixaram de existir, passando tudo o que os usava para o substituto
 *    (ex.: as lojas Minipreço passaram a Auchan).
 *
 * Para adicionar um mercado: acrescente uma linha a DEFAULTS e o logótipo em frontend/public/logos
 * (ver frontend/src/lib/storeLogos.js).
 */
@Component
public class StoreSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(StoreSeeder.class);

    private record Default(String name, String color) {
    }

    private static final List<Default> DEFAULTS = List.of(
            new Default("Pingo Doce", "#BFE3C6"),
            new Default("Continente", "#F6B9B4"),
            new Default("Intermarché", "#FBD2B5"),
            new Default("Lidl", "#BCD6F2"),
            new Default("Aldi", "#C9CCF0"),
            new Default("Mercadona", "#D6EBC0"),
            new Default("Auchan", "#F5C6D6"),
            new Default("Normal", "#E3E3E3"),
            new Default("Homa", "#F2E1B0"));

    /** Mercado retirado → mercado que o substitui. */
    private static final Map<String, String> RETIRED = Map.of("Minipreço", "Auchan");

    private final StoreRepository stores;
    private final EntityManager em;

    public StoreSeeder(StoreRepository stores, EntityManager em) {
        this.stores = stores;
        this.em = em;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (int i = 0; i < DEFAULTS.size(); i++) {
            Default d = DEFAULTS.get(i);
            if (stores.findFirstByFamilyIsNullAndNameIgnoreCase(d.name()).isEmpty()) {
                stores.save(new Store(d.name(), d.color(), null, i + 1, null));
                log.info("Mercado predefinido criado: {}", d.name());
            }
        }
        RETIRED.forEach(this::retire);
    }

    private void retire(String oldName, String replacementName) {
        var old = stores.findFirstByFamilyIsNullAndNameIgnoreCase(oldName);
        if (old.isEmpty()) {
            return;
        }
        Store from = old.get();
        Store to = stores.findFirstByFamilyIsNullAndNameIgnoreCase(replacementName).orElseThrow();
        int moved = 0;
        for (String entity : List.of("ListItem", "ShoppingList", "Trip", "PriceRecord")) {
            moved += em.createQuery("update " + entity + " e set e.store = :to where e.store = :from")
                    .setParameter("to", to)
                    .setParameter("from", from)
                    .executeUpdate();
        }
        em.flush();
        em.clear();
        stores.deleteById(from.getId());
        log.info("Mercado '{}' retirado; {} registos passaram para '{}'", oldName, moved, replacementName);
    }
}
