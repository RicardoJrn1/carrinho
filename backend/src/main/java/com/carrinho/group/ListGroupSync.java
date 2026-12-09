package com.carrinho.group;

import java.util.LinkedHashSet;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.family.FamilyRepository;
import com.carrinho.list.ShoppingListRepository;
import com.carrinho.savedlist.SavedListRepository;

/**
 * No arranque, põe num grupo as listas e listas base de antes dos grupos existirem:
 * ficam no primeiro grupo da família (criado com o nome «Casa», se ainda não houver).
 */
@Component
public class ListGroupSync implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ListGroupSync.class);

    private final ShoppingListRepository lists;
    private final SavedListRepository savedLists;
    private final FamilyRepository families;
    private final GroupService groupService;

    public ListGroupSync(ShoppingListRepository lists, SavedListRepository savedLists, FamilyRepository families,
                         GroupService groupService) {
        this.lists = lists;
        this.savedLists = savedLists;
        this.families = families;
        this.groupService = groupService;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Set<Long> familyIds = new LinkedHashSet<>(lists.findFamilyIdsWithoutGroup());
        familyIds.addAll(savedLists.findFamilyIdsWithoutGroup());
        for (Long familyId : familyIds) {
            ListGroup group = groupService.defaultFor(families.getReferenceById(familyId));
            int movedLists = lists.assignGroupWhereMissing(familyId, group);
            int movedSaved = savedLists.assignGroupWhereMissing(familyId, group);
            log.info("Família {}: {} listas e {} listas base passaram para o grupo «{}»",
                    familyId, movedLists, movedSaved, group.getName());
        }
    }
}
