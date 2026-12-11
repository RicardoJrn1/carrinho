package com.carrinho.list;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class ListDtos {

    private ListDtos() {
    }

    /** Id de secção: letras minúsculas e hífenes (ex.: "frutas-legumes"). */
    static final String CATEGORY_ID = "[a-z][a-z-]{1,29}";

    /** Preços da lista: estimados (de todos) ou os da casa. */
    static final String PRICE_MODE = "ESTIMATED|OWN";

    // ---------- Pedidos ----------

    /**
     * storeId opcional: lista só desse mercado (o ícone passa a ser o logótipo).
     * savedListId opcional: começa com os itens de uma lista base.
     * priceMode opcional: "ESTIMATED" (predefinido) ou "OWN".
     * groupId opcional: grupo da lista (predefinido: o primeiro grupo da família).
     */
    public record CreateListRequest(@NotBlank @Size(max = 80) String name, @Size(max = 8) String emoji, Long storeId,
                                    Long savedListId, @Pattern(regexp = PRICE_MODE) String priceMode, Long groupId) {
    }

    /** Campos nulos não mudam; clearStore = true volta ao ícone genérico; groupId muda a lista de grupo. */
    public record UpdateListRequest(@Size(max = 80) String name, @Size(max = 8) String emoji, Long storeId,
                                    Boolean clearStore, @Pattern(regexp = PRICE_MODE) String priceMode,
                                    Long groupId) {
    }

    public record CreateItemRequest(
            @NotBlank @Size(max = 120) String name,
            @DecimalMin("0.001") @DecimalMax("9999") BigDecimal quantity,
            @Size(max = 10) String unit,
            Long storeId,
            @DecimalMin("0") @DecimalMax("99999") BigDecimal unitPrice,
            /* Embalagem opcional (ex.: 500 + "g"), para o preço por kg/L. */
            @DecimalMin("0.001") @DecimalMax("99999") BigDecimal packSize,
            @Size(max = 4) String packUnit,
            /* Secção da loja (id do frontend, ex.: "doces"); sem valor, usa a que a família escolheu antes. */
            @Pattern(regexp = CATEGORY_ID) String category,
            Boolean storeBrand,
            /* Prioritário (essencial nesta compra). */
            Boolean priority) {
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
            Boolean clearPack,
            /* Muda a secção do item e de todos os itens iguais da família (fica lembrada). */
            @Pattern(regexp = CATEGORY_ID) String category,
            /* true = volta à secção automática (pelo nome). */
            Boolean clearCategory,
            Boolean storeBrand,
            /* Passa o item para outra lista da família (ex.: "sem preferência" comprado no Pingo Doce). */
            Long listId,
            /* Prioritário (essencial nesta compra): marca/desmarca. */
            Boolean priority) {
    }

    // ---------- Respostas ----------

    /** priceMode: "ESTIMATED" ou "OWN"; groupId: grupo onde a lista está. */
    public record ListSummaryDto(Long id, String name, String emoji, Long storeId, long itemCount,
                                 long checkedCount, Instant createdAt, String priceMode, Long groupId) {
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
            String category,
            boolean storeBrand,
            /* Último preço conhecido (histórico), usado quando ainda não há preço anotado. */
            BigDecimal estimatedUnitPrice,
            boolean estimateFromOtherStore,
            /* A estimativa é o preço médio do produto (não há nenhum preço guardado). */
            boolean estimateTypical,
            /* Prioritário: essencial nesta compra. */
            boolean priority,
            String addedByName,
            String addedByColor) {
    }

    /**
     * Resumo de um item que está numa lista da família (ainda não comprado/finalizado).
     * key = nome normalizado (sem acentos/maiúsculas), para detetar o mesmo produto noutro mercado.
     * groupId = grupo da lista do item (a app só junta itens do mesmo grupo).
     * estimatedUnitPrice = estimativa (como na lista) quando o item ainda não tem preço, para os totais.
     */
    public record OpenItemDto(Long id, String name, String key, BigDecimal quantity, String unit, Long storeId,
                              boolean checked, Long listId, String listName, BigDecimal unitPrice,
                              BigDecimal lineTotal, String category, boolean storeBrand, Long groupId,
                              boolean priority, BigDecimal estimatedUnitPrice,
                              boolean estimateTypical) {
    }

    public record ListDetailDto(Long id, String name, String emoji, Long storeId, String priceMode, Long groupId,
                                List<ItemDto> items) {
    }
}
