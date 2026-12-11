package com.carrinho.list;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.category.ProductCategory;
import com.carrinho.category.ProductCategoryRepository;
import com.carrinho.common.ApiException;
import com.carrinho.common.CurrentUser;
import com.carrinho.common.TextUtils;
import com.carrinho.family.Family;
import com.carrinho.group.GroupService;
import com.carrinho.group.ListGroup;
import com.carrinho.list.ListDtos.CreateItemRequest;
import com.carrinho.list.ListDtos.CreateListRequest;
import com.carrinho.list.ListDtos.ItemDto;
import com.carrinho.list.ListDtos.ListDetailDto;
import com.carrinho.list.ListDtos.ListSummaryDto;
import com.carrinho.list.ListDtos.OpenItemDto;
import com.carrinho.list.ListDtos.UpdateItemRequest;
import com.carrinho.list.ListDtos.UpdateListRequest;
import com.carrinho.price.PackSize;
import com.carrinho.price.PriceDtos.Estimate;
import com.carrinho.price.PriceMode;
import com.carrinho.price.PriceService;
import com.carrinho.price.PriceService.EstimateLookup;
import com.carrinho.savedlist.SavedList;
import com.carrinho.savedlist.SavedListItem;
import com.carrinho.savedlist.SavedListRepository;
import com.carrinho.store.Store;
import com.carrinho.store.StoreRepository;

@Service
public class ListService {

    private final ShoppingListRepository lists;
    private final ListItemRepository items;
    private final StoreRepository stores;
    private final PriceService priceService;
    private final SavedListRepository savedLists;
    private final ProductCategoryRepository categories;
    private final GroupService groupService;
    private final CurrentUser currentUser;

    public ListService(ShoppingListRepository lists, ListItemRepository items, StoreRepository stores,
                       PriceService priceService, SavedListRepository savedLists,
                       ProductCategoryRepository categories, GroupService groupService, CurrentUser currentUser) {
        this.lists = lists;
        this.items = items;
        this.stores = stores;
        this.priceService = priceService;
        this.savedLists = savedLists;
        this.categories = categories;
        this.groupService = groupService;
        this.currentUser = currentUser;
    }

    // ---------- Listas ----------

    @Transactional(readOnly = true)
    public List<ListSummaryDto> summaries() {
        Long familyId = currentUser.familyId();
        Map<Long, long[]> counts = new HashMap<>();
        for (Object[] row : items.countsByFamily(familyId)) {
            counts.put((Long) row[0], new long[]{((Number) row[1]).longValue(), ((Number) row[2]).longValue()});
        }
        return lists.findByFamilyIdOrderByCreatedAtDesc(familyId).stream()
                .map(l -> {
                    long[] c = counts.getOrDefault(l.getId(), new long[]{0, 0});
                    return new ListSummaryDto(l.getId(), l.getName(), l.getEmoji(), storeIdOf(l), c[0], c[1],
                            l.getCreatedAt(), PriceMode.of(l).name(), groupIdOf(l));
                })
                .toList();
    }

    /**
     * Todos os itens nas listas da família, com o grupo de cada um: a app só junta os do mesmo grupo
     * (avisar quando um produto já está noutro mercado, itens "sem preferência", total do carrinho).
     */
    @Transactional(readOnly = true)
    public List<OpenItemDto> openItems() {
        List<ListItem> all = items.findAllByFamily(currentUser.familyId());
        // Estimativas de cada lista (cada lista tem a sua forma de preços: estimados ou os da casa).
        Map<Long, EstimateLookup> lookups = new HashMap<>();
        all.stream()
                .filter(i -> i.getUnitPrice() == null)
                .collect(Collectors.groupingBy(i -> i.getList().getId()))
                .forEach((listId, listItems) -> lookups.put(listId, priceService.lookup(listItems.get(0).getList(),
                        listItems.stream().map(ListItem::getName).toList())));
        return all.stream()
                .map(i -> toOpenDto(i, estimateOf(i, lookups.get(i.getList().getId()))))
                .toList();
    }

    private OpenItemDto toOpenDto(ListItem i, Optional<Estimate> estimate) {
        return new OpenItemDto(
                i.getId(),
                i.getName(),
                TextUtils.normalize(i.getName()),
                i.getQuantity(),
                i.getUnit(),
                i.getStore() != null ? i.getStore().getId() : null,
                i.isChecked(),
                i.getList().getId(),
                i.getList().getName(),
                i.getUnitPrice(),
                i.lineTotal(),
                i.getCategory(),
                i.isStoreBrand(),
                groupIdOf(i.getList()),
                i.isPriority(),
                estimate.map(Estimate::unitPrice).orElse(null),
                estimate.map(Estimate::typical).orElse(false));
    }

    @Transactional
    public ListSummaryDto create(CreateListRequest request) {
        ShoppingList list = new ShoppingList();
        list.setFamily(currentUser.family());
        list.setName(request.name().trim());
        list.setEmoji(request.emoji());
        list.setStore(request.storeId() != null ? requireStore(request.storeId()) : null);
        list.setPriceMode(request.priceMode() != null ? request.priceMode() : PriceMode.ESTIMATED.name());
        // Sem grupo indicado (versões antigas da app): o primeiro grupo da família.
        list.setListGroup(request.groupId() != null ? groupService.require(request.groupId())
                : groupService.defaultFor(list.getFamily()));
        lists.save(list);
        int copied = request.savedListId() != null ? copySavedItems(list, request.savedListId()) : 0;
        return new ListSummaryDto(list.getId(), list.getName(), list.getEmoji(), storeIdOf(list), copied, 0,
                list.getCreatedAt(), PriceMode.of(list).name(), groupIdOf(list));
    }

    /** Copia os itens de uma lista base para a lista nova (por marcar, com o preço do mercado). */
    private int copySavedItems(ShoppingList list, Long savedListId) {
        SavedList saved = savedLists.findById(savedListId).orElseThrow(() -> ApiException.notFound("Lista guardada"));
        assertSameFamily(saved.getFamily());
        Long familyId = list.getFamily().getId();
        var addedBy = currentUser.get();
        for (SavedListItem s : saved.getItems()) {
            ListItem item = new ListItem();
            item.setList(list);
            item.setName(s.getName());
            item.setQuantity(s.getQuantity());
            item.setUnit(s.getUnit());
            // Lista de um mercado → esse mercado; "sem preferência" → o mercado guardado de cada item
            // (ou, se a lista base foi guardada de uma lista de um mercado, esse mercado).
            Store savedStore = s.getStore() != null ? s.getStore() : saved.getStore();
            Store store = list.getStore() != null ? list.getStore()
                    : (savedStore != null && savedStore.isVisibleTo(familyId) ? savedStore : null);
            item.setStore(store);
            item.setCategory(learnedCategory(familyId, s.getName()));
            applyLastPrice(item, true);
            item.setAddedBy(addedBy);
            items.save(item);
        }
        return saved.getItems().size();
    }

    @Transactional
    public ListDetailDto update(Long listId, UpdateListRequest request) {
        ShoppingList list = requireList(listId);
        if (request.name() != null && !request.name().isBlank()) {
            list.setName(request.name().trim());
        }
        if (request.emoji() != null) {
            list.setEmoji(request.emoji());
        }
        if (request.priceMode() != null) {
            list.setPriceMode(request.priceMode());
        }
        if (request.groupId() != null) {
            list.setListGroup(groupService.require(request.groupId())); // os itens vão com a lista
        }
        // O mercado fica para o fim: assignStoreToAll grava e limpa a sessão (clearAutomatically),
        // e o que se mudasse na lista depois dele perdia-se.
        if (Boolean.TRUE.equals(request.clearStore())) {
            list.setStore(null); // "Sem preferência": os itens mantêm o mercado que já tinham
        } else if (request.storeId() != null) {
            Store store = requireStore(request.storeId());
            list.setStore(store);
            items.assignStoreToAll(list.getId(), store);
        }
        return detail(listId);
    }

    @Transactional
    public void delete(Long listId) {
        ShoppingList list = requireList(listId);
        items.deleteByListId(list.getId());
        lists.delete(list);
    }

    @Transactional(readOnly = true)
    public ListDetailDto detail(Long listId) {
        ShoppingList list = requireList(listId);
        List<ListItem> listItems = items.findByListIdWithDetails(listId);
        EstimateLookup lookup = priceService.lookup(list, listItems.stream().map(ListItem::getName).toList());
        List<ItemDto> dtos = listItems.stream().map(i -> toDto(i, lookup)).toList();
        return new ListDetailDto(list.getId(), list.getName(), list.getEmoji(), storeIdOf(list),
                PriceMode.of(list).name(), groupIdOf(list), dtos);
    }

    // ---------- Itens ----------

    @Transactional
    public ItemDto addItem(Long listId, CreateItemRequest request) {
        ShoppingList list = requireList(listId);
        ListItem item = new ListItem();
        item.setList(list);
        item.setName(request.name().trim());
        item.setQuantity(request.quantity() != null ? request.quantity() : BigDecimal.ONE);
        item.setUnit(blankToNull(request.unit()));
        if (list.getStore() != null) {
            item.setStore(list.getStore()); // lista "de um mercado": ignora o mercado pedido
        } else {
            item.setStore(request.storeId() != null ? requireStore(request.storeId()) : null);
        }
        PackSize.validate(request.packSize(), request.packUnit());
        item.setPack(request.packSize(), request.packUnit());
        if (request.storeBrand() != null) {
            item.setStoreBrand(request.storeBrand());
        }
        if (request.priority() != null) {
            item.setPriority(request.priority());
        }
        if (request.category() != null) {
            item.setCategory(request.category());
            learnCategory(list.getFamily(), item.getName(), request.category());
        } else {
            item.setCategory(learnedCategory(list.getFamily().getId(), item.getName()));
        }
        if (request.unitPrice() != null) {
            item.setUnitPrice(request.unitPrice());
            rememberPrice(item);
        } else {
            // ex.: arroz no Pingo Doce → 0,89 € (e se era marca branca)
            applyLastPrice(item, request.storeBrand() == null);
        }
        item.setAddedBy(currentUser.get());
        items.save(item);
        return toDto(item);
    }

    @Transactional
    public ItemDto updateItem(Long itemId, UpdateItemRequest request) {
        ListItem item = requireItem(itemId);
        Long storeBefore = item.getStore() != null ? item.getStore().getId() : null;
        if (request.listId() != null && !request.listId().equals(item.getList().getId())) {
            // Passa para outra lista da família; numa lista "de um mercado" fica com esse mercado.
            ShoppingList target = requireList(request.listId());
            item.setList(target);
            if (target.getStore() != null) {
                item.setStore(target.getStore());
            }
        }
        if (request.name() != null && !request.name().isBlank()) {
            item.setName(request.name().trim());
        }
        if (request.quantity() != null) {
            item.setQuantity(request.quantity());
        }
        if (request.unit() != null) {
            item.setUnit(blankToNull(request.unit()));
        }
        boolean changesStore = Boolean.TRUE.equals(request.clearStore()) || request.storeId() != null;
        Store listStore = item.getList().getStore();
        if (changesStore && listStore != null && !listStore.getId().equals(request.storeId())) {
            throw ApiException.badRequest("Esta lista é só do " + listStore.getName()
                    + ". Para escolher outro mercado, mude o ícone da lista para 'Sem preferência'.");
        }
        if (Boolean.TRUE.equals(request.clearStore())) {
            item.setStore(null);
        } else if (request.storeId() != null) {
            item.setStore(requireStore(request.storeId()));
        }
        boolean storeChanged = !Objects.equals(storeBefore, item.getStore() != null ? item.getStore().getId() : null);
        boolean packChanged = false;
        boolean brandChanged = false;
        if (request.storeBrand() != null) {
            brandChanged = item.isStoreBrand() != request.storeBrand();
            item.setStoreBrand(request.storeBrand());
        }
        if (Boolean.TRUE.equals(request.clearCategory())) {
            item.setCategory(null);
            learnCategory(item.getList().getFamily(), item.getName(), null);
        } else if (request.category() != null) {
            item.setCategory(request.category());
            learnCategory(item.getList().getFamily(), item.getName(), request.category());
        }
        if (Boolean.TRUE.equals(request.clearPack())) {
            packChanged = item.getPackSize() != null;
            item.setPack(null, null);
        } else if (request.packSize() != null) {
            PackSize.validate(request.packSize(), request.packUnit());
            packChanged = !PackSize.same(item.getPackSize(), item.getPackUnit(), request.packSize(), request.packUnit());
            item.setPack(request.packSize(), request.packUnit());
        }
        if (Boolean.TRUE.equals(request.clearPrice())) {
            item.setUnitPrice(null);
        } else if (request.unitPrice() != null) {
            item.setUnitPrice(request.unitPrice());
            rememberPrice(item);
        } else if ((packChanged || brandChanged) && item.getUnitPrice() != null && !storeChanged) {
            rememberPrice(item); // mesmo preço, mas agora com o tamanho da embalagem / marca branca
        } else if (storeChanged && item.getStore() != null) {
            if (storeBefore == null && item.getUnitPrice() != null) {
                // Estava "sem mercado" com preço (ex.: sem preferência, comprado aqui): o preço passa a ser deste mercado.
                rememberPrice(item);
            } else {
                // Mudou de um mercado para outro sem dizer o preço: vale o último preço do mercado novo (se houver).
                item.setUnitPrice(null);
                applyLastPrice(item, false);
            }
        }
        if (request.checked() != null) {
            item.setChecked(request.checked());
        }
        if (request.priority() != null) {
            item.setPriority(request.priority());
        }
        if (request.listId() == null) {
            moveBoughtToStoreList(item);
        }
        return toDto(item);
    }

    /**
     * Item de uma lista "sem preferência" comprado num mercado (riscado e com mercado): passa para a lista
     * desse mercado no mesmo grupo, se houver (a mais recente). Assim não ficam dois carrinhos do mesmo
     * mercado e entra na compra quando se finalizar lá.
     */
    private void moveBoughtToStoreList(ListItem item) {
        ShoppingList list = item.getList();
        if (!item.isChecked() || item.getStore() == null || list.getStore() != null || list.getListGroup() == null) {
            return;
        }
        lists.findFirstByListGroupIdAndStoreIdOrderByCreatedAtDescIdDesc(list.getListGroup().getId(),
                item.getStore().getId()).ifPresent(item::setList);
    }

    @Transactional
    public void deleteItem(Long itemId) {
        items.delete(requireItem(itemId));
    }

    // ---------- Apoio (também usado pelo módulo de compras) ----------

    /** Garante que a lista existe e pertence à família do utilizador. */
    @Transactional(readOnly = true)
    public ShoppingList requireList(Long listId) {
        ShoppingList list = lists.findById(listId).orElseThrow(() -> ApiException.notFound("Lista"));
        assertSameFamily(list.getFamily());
        return list;
    }

    public List<ListItem> itemsOf(Long listId) {
        return items.findByListIdWithDetails(listId);
    }

    public void deleteItems(List<ListItem> toDelete) {
        items.deleteAll(toDelete);
    }

    private ListItem requireItem(Long itemId) {
        ListItem item = items.findById(itemId).orElseThrow(() -> ApiException.notFound("Item"));
        assertSameFamily(item.getList().getFamily());
        return item;
    }

    private Store requireStore(Long storeId) {
        Store store = stores.findById(storeId).orElseThrow(() -> ApiException.notFound("Mercado"));
        if (!store.isVisibleTo(currentUser.familyId())) {
            throw ApiException.forbidden();
        }
        return store;
    }

    private void assertSameFamily(Family owner) {
        if (!owner.getId().equals(currentUser.familyId())) {
            throw ApiException.forbidden();
        }
    }

    /**
     * Item sem preço: usa o preço deste produto no mercado do item (o estimado ou o da casa, conforme a lista).
     * Se o item ainda não tem unidade, adota a do preço guardado (ex.: bananas ao kg).
     * adoptBrand: o item fica "marca branca" se o preço guardado era da marca branca.
     */
    private void applyLastPrice(ListItem item, boolean adoptBrand) {
        if (item.getUnitPrice() != null || item.getStore() == null) {
            return;
        }
        priceService.lastAt(item.getList(), item.getName(), item.getStore().getId()).ifPresent(last -> {
            if (item.getUnit() == null) {
                item.setUnit(last.getUnit());
            }
            if (PriceService.sameUnit(item.getUnit(), last.getUnit())) {
                item.setUnitPrice(last.getUnitPrice());
                if (item.getPackSize() == null) {
                    item.setPack(last.getPackSize(), last.getPackUnit());
                }
                if (adoptBrand && last.isStoreBrand()) {
                    item.setStoreBrand(true);
                }
            }
        });
    }

    /** Guarda o preço do item como o preço do produto no mercado do item (conforme a lista e quem anota). */
    private void rememberPrice(ListItem item) {
        priceService.remember(item.getList(), currentUser.get(), item.getName(), item.getStore(), item.getUnitPrice(),
                item.getUnit(), item.getPackSize(), item.getPackUnit(), item.isStoreBrand());
    }

    /** Secção que a família escolheu para este produto (null = automática, pelo nome). */
    private String learnedCategory(Long familyId, String productName) {
        return categories.findByFamilyIdAndProductKey(familyId, TextUtils.normalize(productName))
                .map(ProductCategory::getCategory)
                .orElse(null);
    }

    /**
     * Lembra a secção escolhida para um produto (null = volta à automática) e aplica-a já
     * a todos os itens iguais nas listas da família.
     */
    private void learnCategory(Family family, String productName, String category) {
        String key = TextUtils.normalize(productName);
        var existing = categories.findByFamilyIdAndProductKey(family.getId(), key);
        if (category == null) {
            existing.ifPresent(categories::delete);
        } else if (existing.isPresent()) {
            existing.get().setCategory(category);
        } else {
            categories.save(new ProductCategory(family, key, category));
        }
        for (ListItem other : items.findAllByFamily(family.getId())) {
            if (key.equals(TextUtils.normalize(other.getName()))) {
                other.setCategory(category);
            }
        }
    }

    /**
     * Repõe um item comprado na lista (ao desfazer uma compra finalizada): fica riscado,
     * com o preço que tinha. Numa lista "de um mercado" vai sempre para esse mercado.
     */
    @Transactional
    public void restoreItem(ShoppingList list, Store store, String name, BigDecimal quantity, String unit,
                            BigDecimal unitPrice, BigDecimal packSize, String packUnit) {
        ListItem item = new ListItem();
        item.setList(list);
        item.setName(name);
        item.setQuantity(quantity);
        item.setUnit(unit);
        item.setStore(list.getStore() != null ? list.getStore() : store);
        item.setUnitPrice(unitPrice);
        item.setPack(packSize, packUnit);
        item.setCategory(learnedCategory(list.getFamily().getId(), name));
        item.setChecked(true);
        item.setAddedBy(currentUser.get());
        items.save(item);
    }

    private ItemDto toDto(ListItem item) {
        EstimateLookup lookup = priceService.lookup(item.getList(), List.of(item.getName()));
        return toDto(item, lookup);
    }

    private static ItemDto toDto(ListItem item, EstimateLookup lookup) {
        Long storeId = item.getStore() != null ? item.getStore().getId() : null;
        Estimate estimate = item.getUnitPrice() == null
                ? lookup.estimate(item.getName(), storeId, item.getUnit()).orElse(null)
                : null;
        var addedBy = item.getAddedBy();
        return new ItemDto(
                item.getId(),
                item.getName(),
                item.getQuantity(),
                item.getUnit(),
                storeId,
                item.isChecked(),
                item.getUnitPrice(),
                item.lineTotal(),
                item.getPackSize(),
                item.getPackUnit(),
                item.getCategory(),
                item.isStoreBrand(),
                estimate != null ? estimate.unitPrice() : null,
                estimate != null && estimate.fromOtherStore(),
                estimate != null && estimate.typical(),
                item.isPriority(),
                addedBy != null ? addedBy.getName() : null,
                addedBy != null ? addedBy.getAvatarColor() : null);
    }

    /** Estimativa de um item sem preço (vazia se tem preço ou não há estimativa). */
    private static Optional<Estimate> estimateOf(ListItem item, EstimateLookup lookup) {
        if (item.getUnitPrice() != null || lookup == null) {
            return Optional.empty();
        }
        Long storeId = item.getStore() != null ? item.getStore().getId() : null;
        return lookup.estimate(item.getName(), storeId, item.getUnit());
    }

        private static Long storeIdOf(ShoppingList list) {
        return list.getStore() != null ? list.getStore().getId() : null;
    }

    private static Long groupIdOf(ShoppingList list) {
        ListGroup group = list.getListGroup();
        return group != null ? group.getId() : null;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
