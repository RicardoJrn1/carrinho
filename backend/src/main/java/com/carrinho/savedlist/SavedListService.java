package com.carrinho.savedlist;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.common.ApiException;
import com.carrinho.common.CurrentUser;
import com.carrinho.list.ListItem;
import com.carrinho.list.ListService;
import com.carrinho.list.ShoppingList;
import com.carrinho.savedlist.SavedListDtos.SavedListDto;

@Service
public class SavedListService {

    private final SavedListRepository savedLists;
    private final ListService listService;
    private final CurrentUser currentUser;

    public SavedListService(SavedListRepository savedLists, ListService listService, CurrentUser currentUser) {
        this.savedLists = savedLists;
        this.listService = listService;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public List<SavedListDto> all() {
        return savedLists.findByFamilyIdOrderBySavedAtDesc(currentUser.familyId()).stream()
                .map(SavedListDto::from)
                .toList();
    }

    /**
     * Guarda os itens de uma lista como "lista base" do mercado dela.
     * Se já existir uma para esse mercado, é substituída (vale sempre a última).
     */
    @Transactional
    public SavedListDto saveFromList(Long listId) {
        ShoppingList list = listService.requireList(listId);
        List<ListItem> items = listService.itemsOf(list.getId());
        if (items.isEmpty()) {
            throw ApiException.badRequest("A lista está vazia: adicione itens antes de a guardar");
        }

        Long familyId = list.getFamily().getId();
        SavedList saved = (list.getStore() != null
                ? savedLists.findFirstByFamilyIdAndStoreId(familyId, list.getStore().getId())
                : savedLists.findFirstByFamilyIdAndStoreIsNull(familyId))
                .orElseGet(() -> {
                    SavedList s = new SavedList();
                    s.setFamily(list.getFamily());
                    s.setStore(list.getStore());
                    return s;
                });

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
