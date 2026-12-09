package com.carrinho.list;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.carrinho.group.ListGroup;

public interface ShoppingListRepository extends JpaRepository<ShoppingList, Long> {

    List<ShoppingList> findByFamilyIdOrderByCreatedAtDesc(Long familyId);

    /** A lista mais recente do grupo só de um mercado (para onde vai o que se compra lá). */
    Optional<ShoppingList> findFirstByListGroupIdAndStoreIdOrderByCreatedAtDescIdDesc(Long groupId, Long storeId);

    /** [listId, storeId] de todas as listas "de um mercado". */
    @Query("select l.id, l.store.id from ShoppingList l where l.store is not null")
    List<Object[]> findStoreListIds();

    long countByListGroupId(Long groupId);

    /** [groupId, número de listas] dos grupos da família. */
    @Query("""
            select l.listGroup.id, count(l) from ShoppingList l
            where l.family.id = :familyId and l.listGroup is not null
            group by l.listGroup.id
            """)
    List<Object[]> countsByGroup(@Param("familyId") Long familyId);

    /** Famílias com listas de antes dos grupos existirem. */
    @Query("select distinct l.family.id from ShoppingList l where l.listGroup is null")
    List<Long> findFamilyIdsWithoutGroup();

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update ShoppingList l set l.listGroup = :group where l.family.id = :familyId and l.listGroup is null")
    int assignGroupWhereMissing(@Param("familyId") Long familyId, @Param("group") ListGroup group);
}
