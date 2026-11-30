package com.carrinho.store;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StoreRepository extends JpaRepository<Store, Long> {

    @Query("""
            select s from Store s
            where s.family is null or s.family.id = :familyId
            order by s.sortOrder asc, s.name asc
            """)
    List<Store> findVisibleTo(@Param("familyId") Long familyId);

    Optional<Store> findFirstByFamilyIsNullAndNameIgnoreCase(String name);
}
