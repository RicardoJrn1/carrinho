package com.carrinho.trip;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TripRepository extends JpaRepository<Trip, Long> {

    @Query("""
            select t from Trip t
            left join fetch t.store
            left join fetch t.user
            where t.family.id = :familyId
            order by t.purchasedAt desc
            """)
    List<Trip> findByFamilyLatestFirst(@Param("familyId") Long familyId);

    @Query("""
            select distinct t from Trip t
            left join fetch t.items
            left join fetch t.store
            left join fetch t.user
            where t.id = :id
            """)
    Optional<Trip> findWithItems(@Param("id") Long id);

    /** O grupo foi apagado: as compras ficam no histórico, sem grupo. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update Trip t set t.listGroup = null where t.listGroup.id = :groupId")
    int clearGroup(@Param("groupId") Long groupId);
}
