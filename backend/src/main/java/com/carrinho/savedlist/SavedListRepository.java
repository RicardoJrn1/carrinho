package com.carrinho.savedlist;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SavedListRepository extends JpaRepository<SavedList, Long> {

    List<SavedList> findByFamilyIdOrderByIdAsc(Long familyId);

    long countByFamilyId(Long familyId);

    Optional<SavedList> findFirstByFamilyIdAndStoreId(Long familyId, Long storeId);

    Optional<SavedList> findFirstByFamilyIdAndStoreIsNull(Long familyId);
}
