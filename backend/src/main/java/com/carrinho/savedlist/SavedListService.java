package com.carrinho.savedlist;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.common.ApiException;
import com.carrinho.common.CurrentUser;
import com.carrinho.group.GroupService;
import com.carrinho.group.ListGroup;
import com.carrinho.list.ListItem;
import com.carrinho.list.ListService;
import com.carrinho.list.ShoppingList;
import com.carrinho.savedlist.SavedListDtos.SavedListDto;

@Service
public class SavedListService {

    private final SavedListRepository savedLists;
    private final ListService listService;
    private final GroupService groupService;
    private final CurrentUser currentUser;

    public SavedListService(SavedListRepository savedLists, ListService listService, GroupService groupService,
                            CurrentUser currentUser) {
        this.savedLists = savedLists;
        this.listService = listService;
        this.groupService = groupService;
        this.currentUser = currentUser;
    }

    /** Listas base da família (de todos os grupos), a mais recente primeiro. */
    @Transactional(readOnly = true)
    public List<SavedListDto> all() {
        return savedLists.findByFamilyIdOrderBySavedAtDesc(currentUser.familyId()).stream()
                .map(SavedListDto::from)
                .toList();
    }

    /**
     * Guarda os itens de uma lista como "lista base" do grupo e do mercado dela.
     * Se já existir uma para esse grupo e mercado, é substituída (vale sempre a última).
     */
    @Transactional
    public SavedListDto saveFromList(Long listId) {
        ShoppingList list = listService.requireList(listId);
        List<ListItem> items = listService.itemsOf(list.getId());
        if (items.isEmpty()) {
            throw ApiException.badRequest("A lista está vazia: adicione itens antes de a guardar");
        }

        ListGroup group = list.getListGroup() != null ? list.getListGroup() : groupService.defaultFor(list.getFamily());
        List<SavedList> existing = list.getStore() != null
                ? savedLists.findByListGroupIdAndStoreIdOrderBySavedAtDesc(group.getId(), list.getStore().getId())
                : savedLists.findByListGroupIdAndStoreIsNullOrderBySavedAtDesc(group.getId());
        SavedList saved;
        if (existing.isEmpty()) {
            saved = new SavedList();
            saved.setFamily(list.getFamily());
            saved.setListGroup(group);
            saved.setStore(list.getStore());
        } else {
            saved = existing.get(0);
            // Fica só uma por grupo e mercado (podia haver mais, de versões antigas da app).
            savedLists.deleteAll(existing.subList(1, existing.size()));
        }

        List<SavedListItem> copy = new ArrayList<>();
        for (int i = 0; i < items.size(); i++) {
            ListItem item = items.get(i);
            // Numa lista de um mercado, o mercado é o da lista; nas "sem preferência" guarda o de cada item.
            copy.add(new SavedListItem(item.getName(), item.getQuantity(), item.getUnit(),
                    list.getStore() == null ? item.getStore() : null, i));
        }
        saved.setName(list.getName());
        saved.setSavedBy(currentUser.get());
        saved.replaceItems(copy);
        return SavedListDto.from(savedLists.save(saved));
    }
}
