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
import com.carrinho.savedlist.SavedListDtos.SaveRequest;
import com.carrinho.savedlist.SavedListDtos.SavedListDto;

@Service
public class SavedListService {

    /** Grupos (listas base) por família. */
    public static final int MAX_GROUPS = 5;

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
        return savedLists.findByFamilyIdOrderByIdAsc(currentUser.familyId()).stream()
                .map(SavedListDto::from)
                .toList();
    }

    /**
     * Guarda os itens de uma lista num grupo:
     *  - request.savedListId → substitui os itens desse grupo (vale sempre a última);
     *  - request.name → cria um grupo novo com esse nome (até {@link #MAX_GROUPS});
     *  - sem nada (versões antigas da app) → o grupo guardado do mesmo mercado, ou um novo com o nome da lista.
     */
    @Transactional
    public SavedListDto saveFromList(Long listId, SaveRequest request) {
        ShoppingList list = listService.requireList(listId);
        List<ListItem> items = listService.itemsOf(list.getId());
        if (items.isEmpty()) {
            throw ApiException.badRequest("A lista está vazia: adicione itens antes de a guardar");
        }

        Long familyId = list.getFamily().getId();
        SavedList saved;
        if (request != null && request.savedListId() != null) {
            saved = require(request.savedListId());
        } else if (request != null && request.name() != null && !request.name().isBlank()) {
            saved = newGroup(list, request.name().trim());
        } else {
            saved = (list.getStore() != null
                    ? savedLists.findFirstByFamilyIdAndStoreId(familyId, list.getStore().getId())
                    : savedLists.findFirstByFamilyIdAndStoreIsNull(familyId))
                    .orElseGet(() -> newGroup(list, list.getName()));
        }

        List<SavedListItem> copy = new ArrayList<>();
        for (int i = 0; i < items.size(); i++) {
            ListItem item = items.get(i);
            // Numa lista de um mercado, o mercado é o da lista; nas "sem preferência" guarda o de cada item.
            copy.add(new SavedListItem(item.getName(), item.getQuantity(), item.getUnit(),
                    list.getStore() == null ? item.getStore() : null, i));
        }
        saved.setStore(list.getStore());
        saved.setSavedBy(currentUser.get());
        saved.replaceItems(copy);
        return SavedListDto.from(savedLists.save(saved));
    }

    @Transactional
    public SavedListDto rename(Long id, String name) {
        SavedList saved = require(id);
        saved.setName(name.trim());
        return SavedListDto.from(saved);
    }

    @Transactional
    public void delete(Long id) {
        savedLists.delete(require(id));
    }

    private SavedList newGroup(ShoppingList list, String name) {
        if (savedLists.countByFamilyId(list.getFamily().getId()) >= MAX_GROUPS) {
            throw ApiException.badRequest("Já tem " + MAX_GROUPS
                    + " grupos: guarde por cima de um deles ou apague um primeiro");
        }
        SavedList s = new SavedList();
        s.setFamily(list.getFamily());
        s.setName(name.length() > 40 ? name.substring(0, 40) : name);
        return s;
    }

    private SavedList require(Long id) {
        SavedList saved = savedLists.findById(id).orElseThrow(() -> ApiException.notFound("Grupo"));
        if (!saved.getFamily().getId().equals(currentUser.familyId())) {
            throw ApiException.forbidden();
        }
        return saved;
    }
}
