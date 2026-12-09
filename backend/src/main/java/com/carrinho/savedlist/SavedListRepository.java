package com.carrinho.savedlist;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.carrinho.group.ListGroup;

public interface SavedListRepository extends JpaRepository<SavedList, Long> {

    List<SavedList> findByFamilyIdOrderBySavedAtDesc(Long familyId);

    List<SavedList> findByListGroupId(Long groupId);

    /** As listas base do grupo para um mercado, a mais recente primeiro (normalmente só há uma). */
    List<SavedList> findByListGroupIdAndStoreIdOrderBySavedAtDesc(Long groupId, Long storeId);

    /** Idem, para "sem preferência". */
    List<SavedList> findByListGroupIdAndStoreIsNullOrderBySavedAtDesc(Long groupId);

    /** Famílias com listas base de antes dos grupos existirem. */
    @Query("select distinct s.family.id from SavedList s where s.listGroup is null")
    List<Long> findFamilyIdsWithoutGroup();

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update SavedList s set s.listGroup = :group where s.family.id = :familyId and s.listGroup is null")
    int assignGroupWhereMissing(@Param("familyId") Long familyId, @Param("group") ListGroup group);
}
