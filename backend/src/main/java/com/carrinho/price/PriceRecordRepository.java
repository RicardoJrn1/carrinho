package com.carrinho.price;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PriceRecordRepository extends JpaRepository<PriceRecord, Long> {

    @Query("""
            select p from PriceRecord p
            left join fetch p.store
            where p.family.id = :familyId and p.productKey in :keys
            order by p.recordedAt desc
            """)
    List<PriceRecord> findLatestFirst(@Param("familyId") Long familyId, @Param("keys") Collection<String> keys);

    @Query("""
            select p from PriceRecord p
            left join fetch p.store
            where p.family.id = :familyId
            order by p.recordedAt desc
            """)
    List<PriceRecord> findAllLatestFirst(@Param("familyId") Long familyId);

    /** Último preço de um produto num mercado. */
    Optional<PriceRecord> findFirstByFamilyIdAndProductKeyAndStoreIdOrderByRecordedAtDesc(
            Long familyId, String productKey, Long storeId);
}
