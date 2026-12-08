package com.carrinho.category;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductCategoryRepository extends JpaRepository<ProductCategory, Long> {

    Optional<ProductCategory> findByFamilyIdAndProductKey(Long familyId, String productKey);
}
