package com.carrinho.list;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.store.StoreRepository;

/**
 * No arranque, garante a regra "lista de um mercado = todos os itens nesse mercado".
 * Corrige listas criadas antes desta regra existir (itens que tinham ficado noutros mercados).
 */
@Component
public class StoreListSync implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(StoreListSync.class);

    private final ShoppingListRepository lists;
    private final ListItemRepository items;
    private final StoreRepository stores;

    public StoreListSync(ShoppingListRepository lists, ListItemRepository items, StoreRepository stores) {
        this.lists = lists;
        this.items = items;
        this.stores = stores;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (Object[] row : lists.findStoreListIds()) {
            Long listId = (Long) row[0];
            Long storeId = (Long) row[1];
            int moved = items.assignStoreToAll(listId, stores.getReferenceById(storeId));
            if (moved > 0) {
                log.info("Lista {}: {} itens passaram para o mercado da lista", listId, moved);
            }
        }
    }
}
