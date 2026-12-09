package com.carrinho.group;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ListGroupRepository extends JpaRepository<ListGroup, Long> {

    /** Pela ordem em que foram criados (o primeiro é o grupo por omissão). */
    List<ListGroup> findByFamilyIdOrderByCreatedAtAscIdAsc(Long familyId);

    long countByFamilyId(Long familyId);
}
