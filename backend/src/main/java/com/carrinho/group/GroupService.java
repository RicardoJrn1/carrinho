package com.carrinho.group;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.common.ApiException;
import com.carrinho.common.CurrentUser;
import com.carrinho.family.Family;
import com.carrinho.group.GroupDtos.GroupDto;
import com.carrinho.list.ShoppingListRepository;
import com.carrinho.savedlist.SavedListRepository;
import com.carrinho.trip.TripRepository;

@Service
public class GroupService {

    /** Grupos por família. */
    public static final int MAX_GROUPS = 5;
    /** Nome do primeiro grupo, criado sozinho (pode mudar-se). */
    public static final String DEFAULT_NAME = "Casa";

    private final ListGroupRepository groups;
    private final ShoppingListRepository lists;
    private final SavedListRepository savedLists;
    private final TripRepository trips;
    private final CurrentUser currentUser;

    public GroupService(ListGroupRepository groups, ShoppingListRepository lists, SavedListRepository savedLists,
                        TripRepository trips, CurrentUser currentUser) {
        this.groups = groups;
        this.lists = lists;
        this.savedLists = savedLists;
        this.trips = trips;
        this.currentUser = currentUser;
    }

    /** Grupos da família, pela ordem em que foram criados. Há sempre pelo menos um. */
    @Transactional
    public List<GroupDto> all() {
        Family family = currentUser.family();
        defaultFor(family);
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : lists.countsByGroup(family.getId())) {
            counts.put((Long) row[0], ((Number) row[1]).longValue());
        }
        return groups.findByFamilyIdOrderByCreatedAtAscIdAsc(family.getId()).stream()
                .map(g -> new GroupDto(g.getId(), g.getName(), counts.getOrDefault(g.getId(), 0L)))
                .toList();
    }

    @Transactional
    public GroupDto create(String name) {
        Family family = currentUser.family();
        if (groups.countByFamilyId(family.getId()) >= MAX_GROUPS) {
            throw ApiException.badRequest("Já tem " + MAX_GROUPS + " grupos: apague um para criar outro");
        }
        ListGroup group = groups.save(new ListGroup(family, name.trim()));
        return new GroupDto(group.getId(), group.getName(), 0);
    }

    @Transactional
    public GroupDto rename(Long id, String name) {
        ListGroup group = require(id);
        group.setName(name.trim());
        return new GroupDto(group.getId(), group.getName(), lists.countByListGroupId(group.getId()));
    }

    /**
     * Apaga um grupo vazio (as listas têm de ser mudadas de grupo ou apagadas antes) e as listas base dele.
     * As compras feitas nesse grupo ficam no histórico, só deixam de dizer o grupo.
     */
    @Transactional
    public void delete(Long id) {
        ListGroup group = require(id);
        if (groups.countByFamilyId(group.getFamily().getId()) <= 1) {
            throw ApiException.badRequest("Tem de haver pelo menos um grupo");
        }
        long count = lists.countByListGroupId(group.getId());
        if (count > 0) {
            throw ApiException.badRequest("O grupo «" + group.getName() + "» ainda tem " + count
                    + (count == 1 ? " lista" : " listas") + ": mude-as de grupo ou apague-as primeiro");
        }
        savedLists.deleteAll(savedLists.findByListGroupId(group.getId()));
        trips.clearGroup(group.getId());
        groups.delete(group);
    }

    /** O grupo, se for da família de quem pede. */
    @Transactional(readOnly = true)
    public ListGroup require(Long id) {
        ListGroup group = groups.findById(id).orElseThrow(() -> ApiException.notFound("Grupo"));
        if (!group.getFamily().getId().equals(currentUser.familyId())) {
            throw ApiException.forbidden();
        }
        return group;
    }

    /** O primeiro grupo da família (criado agora, com o nome «Casa», se ainda não houver nenhum). */
    @Transactional
    public ListGroup defaultFor(Family family) {
        return groups.findByFamilyIdOrderByCreatedAtAscIdAsc(family.getId()).stream()
                .findFirst()
                .orElseGet(() -> groups.save(new ListGroup(family, DEFAULT_NAME)));
    }
}
