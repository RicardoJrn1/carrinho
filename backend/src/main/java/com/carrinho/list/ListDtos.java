package com.carrinho.list;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class ListDtos {

    private ListDtos() {
    }

    // ---------- Pedidos ----------

    /**
     * storeId opcional: lista só desse mercado (o ícone passa a ser o logótipo).
     * savedListId opcional: começa com os itens de uma "lista base" guardada.
     */
    public record CreateListRequest(@NotBlank @Size(max = 80) String name, @Size(max = 8) String emoji, Long storeId,
                                    Long savedListId) {
    }

    /** Campos nulos não mudam; clearStore = true volta ao ícone genérico. */
    public record UpdateListRequest(@Size(max = 80) String name, @Size(max = 8) String emoji, Long storeId,
                                    Boolean clearStore) {
    }

    public record CreateItemRequest(
            @NotBlank @Size(max = 120) String name,
            @DecimalMin("0.001") @DecimalMax("9999") BigDecimal quantity,
            @Size(max = 10) String unit,
            Long storeId,
            @DecimalMin("0") @DecimalMax("99999") BigDecimal unitPrice,
            /* Embalagem opcional (ex.: 500 + "g"), para o preço por kg/L. */
            @DecimalMin("0.001") @DecimalMax("99999") BigDecimal packSize,
            @Size(max = 4) String packUnit) {
    }

    /**
     * Atualização parcial: campos nulos não são alterados.
     * Para remover o mercado ou o preço use {@code clearStore} / {@code clearPrice}.
     */
    public record UpdateItemRequest(
            @Size(max = 120) String name,
            @DecimalMin("0.001") @DecimalMax("9999") BigDecimal quantity,
            @Size(max = 10) String unit,
            Long storeId,
            Boolean clearStore,
            @DecimalMin("0") @DecimalMax("99999") BigDecimal unitPrice,
            Boolean clearPrice,
            Boolean checked,
            @DecimalMin("0.001") @DecimalMax("99999") BigDecimal packSize,
            @Size(max = 4) String packUnit,
            Boolean clearPack) {
    }

    // ---------- Respostas ----------

    public record ListSummaryDto(Long id, String name, String emoji, Long storeId, long itemCount,
                                 long checkedCount, Instant createdAt) {
    }

    public record ItemDto(
            Long id,
            String name,
            BigDecimal quantity,
            String unit,
            Long storeId,
            boolean checked,
            BigDecimal unitPrice,
            BigDecimal lineTotal,
            BigDecimal packSize,
            String packUnit,
            /* Último preço conhecido (histórico), usado quando ainda não há preço anotado. */
            BigDecimal estimatedUnitPrice,
            boolean estimateFromOtherStore,
            String addedByName,
            String addedByColor) {
    }

    /**
     * Resumo de um item que está numa lista da família (ainda não comprado/finalizado).
     * key = nome normalizado (sem acentos/maiúsculas), para detetar o mesmo produto noutro mercado.
     */
    public record OpenItemDto(Long id, String name, String key, BigDecimal quantity, String unit, Long storeId,
                              boolean checked, Long listId, String listName) {
    }

    public record ListDetailDto(Long id, String name, String emoji, Long storeId, List<ItemDto> items) {
    }
}
