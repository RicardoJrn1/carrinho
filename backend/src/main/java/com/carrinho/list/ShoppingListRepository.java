package com.carrinho.list;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ShoppingListRepository extends JpaRepository<ShoppingList, Long> {

    List<ShoppingList> findByFamilyIdOrderByCreatedAtDesc(Long familyId);

    /** A lista mais recente da família só de um mercado (para onde vai o que se compra lá). */
    Optional<ShoppingList> findFirstByFamilyIdAndStoreIdOrderByCreatedAtDescIdDesc(Long familyId, Long storeId);

    /** [listId, storeId] de todas as listas "de um mercado". */
    @Query("select l.id, l.store.id from ShoppingList l where l.store is not null")
    List<Object[]> findStoreListIds();
}
