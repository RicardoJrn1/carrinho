package com.carrinho.user;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsernameIgnoreCase(String username);

    boolean existsByUsernameIgnoreCase(String username);

    List<User> findByFamilyIdOrderByNameAsc(Long familyId);

    List<User> findByFamilyIdOrderByCreatedAtAscIdAsc(Long familyId);

    List<User> findByUsernameIn(Collection<String> usernames);
}
