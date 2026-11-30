package com.carrinho.list;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.carrinho.store.Store;

public interface ListItemRepository extends JpaRepository<ListItem, Long> {

    @Query("""
            select i from ListItem i
            left join fetch i.store
            left join fetch i.addedBy
            where i.list.id = :listId
            order by i.createdAt asc
            """)
    List<ListItem> findByListIdWithDetails(@Param("listId") Long listId);

    @Query("""
            select i from ListItem i
            join fetch i.list l
            left join fetch i.store
            where l.family.id = :familyId
            order by i.createdAt asc
            """)
    List<ListItem> findAllByFamily(@Param("familyId") Long familyId);

    @Query("""
            select i.list.id, count(i), sum(case when i.checked = true then 1 else 0 end)
            from ListItem i
            where i.list.family.id = :familyId
            group by i.list.id
            """)
    List<Object[]> countsByFamily(@Param("familyId") Long familyId);

    @Modifying
    @Query("delete from ListItem i where i.list.id = :listId")
    void deleteByListId(@Param("listId") Long listId);

    /** Lista "de um mercado": todos os itens passam para esse mercado. Devolve quantos mudaram. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update ListItem i set i.store = :store
            where i.list.id = :listId and (i.store is null or i.store <> :store)
            """)
    int assignStoreToAll(@Param("listId") Long listId, @Param("store") Store store);
}
