package com.carrinho.family;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.user.User;

/**
 * No arranque, dá um responsável às famílias criadas antes de esta função existir:
 * o membro mais antigo com utilizador e senha (ou, não havendo, o mais antigo).
 */
@Component
public class FamilyOwnerSync implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(FamilyOwnerSync.class);

    private final FamilyRepository families;
    private final FamilyService familyService;

    public FamilyOwnerSync(FamilyRepository families, FamilyService familyService) {
        this.families = families;
        this.familyService = familyService;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (Family family : families.findByOwnerIsNull()) {
            User owner = familyService.chooseOwner(family, null);
            if (owner != null) {
                family.setOwner(owner);
                log.info("Família '{}': responsável passa a ser '{}'", family.getName(), owner.getName());
            }
        }
    }
}
