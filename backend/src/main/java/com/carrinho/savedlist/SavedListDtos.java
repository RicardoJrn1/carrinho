package com.carrinho.savedlist;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class SavedListDtos {

    private SavedListDtos() {
    }

    public record SavedListItemDto(String name, BigDecimal quantity, String unit, Long storeId) {
    }

    /** Lista base de um grupo (groupId) para um mercado (storeId nulo = "sem preferência"). */
    public record SavedListDto(Long id, Long groupId, Long storeId, String name, Instant savedAt, String savedByName,
                               int itemCount, List<SavedListItemDto> items) {

        static SavedListDto from(SavedList s) {
            List<SavedListItemDto> items = s.getItems().stream()
                    .map(i -> new SavedListItemDto(i.getName(), i.getQuantity(), i.getUnit(),
                            i.getStore() != null ? i.getStore().getId() : null))
                    .toList();
            return new SavedListDto(
                    s.getId(),
                    s.getListGroup() != null ? s.getListGroup().getId() : null,
                    s.getStore() != null ? s.getStore().getId() : null,
                    s.getName(),
                    s.getSavedAt(),
                    s.getSavedBy() != null ? s.getSavedBy().getName() : null,
                    items.size(),
                    items);
        }
    }
}
