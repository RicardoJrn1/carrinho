package com.carrinho.savedlist;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class SavedListDtos {

    private SavedListDtos() {
    }

    /**
     * Guardar uma lista num grupo:
     *  - savedListId → substitui os itens desse grupo;
     *  - name (sem savedListId) → cria um grupo novo com esse nome.
     */
    public record SaveRequest(Long savedListId, @Size(max = 40) String name) {
    }

    public record RenameRequest(@NotBlank @Size(max = 40) String name) {
    }

    public record SavedListItemDto(String name, BigDecimal quantity, String unit, Long storeId) {
    }

    /** storeId: mercado da lista de onde o grupo foi guardado (nulo = "sem preferência"). */
    public record SavedListDto(Long id, Long storeId, String name, Instant savedAt, String savedByName,
                               int itemCount, List<SavedListItemDto> items) {

        static SavedListDto from(SavedList s) {
            List<SavedListItemDto> items = s.getItems().stream()
                    .map(i -> new SavedListItemDto(i.getName(), i.getQuantity(), i.getUnit(),
                            i.getStore() != null ? i.getStore().getId() : null))
                    .toList();
            return new SavedListDto(
                    s.getId(),
                    s.getStore() != null ? s.getStore().getId() : null,
                    s.getName(),
                    s.getSavedAt(),
                    s.getSavedBy() != null ? s.getSavedBy().getName() : null,
                    items.size(),
                    items);
        }
    }
}
