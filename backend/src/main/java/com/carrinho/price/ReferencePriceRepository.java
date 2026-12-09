package com.carrinho.price;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReferencePriceRepository extends JpaRepository<ReferencePrice, Long> {

    Optional<ReferencePrice> findByProductKeyAndStoreId(String productKey, Long storeId);

    @Query("""
            select p from ReferencePrice p
            join fetch p.store
            where p.productKey in :keys
            order by p.recordedAt desc
            """)
    List<ReferencePrice> findLatestFirst(@Param("keys") Collection<String> keys);

    @Query("""
            select p from ReferencePrice p
            join fetch p.store
            order by p.recordedAt desc
            """)
    List<ReferencePrice> findAllLatestFirst();
}
