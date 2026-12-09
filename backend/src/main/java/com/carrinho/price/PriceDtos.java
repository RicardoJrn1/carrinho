package com.carrinho.price;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class PriceDtos {

    private PriceDtos() {
    }

    /**
     * Último preço conhecido de um produto num mercado.
     * pricePerBase / baseUnit: preço por kg ou L, quando se sabe (vendido a peso ou com tamanho da embalagem).
     * estimated: é um preço estimado (de todos), não da casa.
     */
    public record StorePriceDto(Long storeId, BigDecimal unitPrice, String unit, BigDecimal packSize, String packUnit,
                                BigDecimal pricePerBase, String baseUnit, boolean storeBrand, Instant recordedAt,
                                boolean estimated) {
    }

    /**
     * manager: o utilizador pode alterar os preços estimados.
     * managers: nomes de quem os gere (para explicar de onde vêm).
     */
    public record PriceSettingsDto(boolean manager, List<String> managers) {
    }

    /** Comparação de preços de um produto entre mercados. */
    public record ProductPricesDto(
            String key,
            String name,
            List<StorePriceDto> prices,
            Long cheapestStoreId,
            Instant lastBoughtAt) {
    }

    /** Estimativa de preço para um item ainda sem preço anotado. */
    public record Estimate(BigDecimal unitPrice, Long storeId, boolean fromOtherStore) {
    }
}
