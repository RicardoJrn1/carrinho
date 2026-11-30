package com.carrinho.list;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ShoppingListRepository extends JpaRepository<ShoppingList, Long> {

    List<ShoppingList> findByFamilyIdOrderByCreatedAtDesc(Long familyId);

    /** [listId, storeId] de todas as listas "de um mercado". */
    @Query("select l.id, l.store.id from ShoppingList l where l.store is not null")
    List<Object[]> findStoreListIds();
}
