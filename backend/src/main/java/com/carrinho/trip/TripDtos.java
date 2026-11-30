package com.carrinho.trip;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class TripDtos {

    private TripDtos() {
    }

    /** storeId nulo = finalizar os itens riscados que estão "sem mercado". */
    public record CheckoutRequest(Long storeId) {
    }

    public record TripItemDto(String name, BigDecimal quantity, String unit, BigDecimal unitPrice,
                              BigDecimal lineTotal) {
    }

    public record TripSummaryDto(Long id, Long storeId, String userName, BigDecimal total, int itemCount,
                                 Instant purchasedAt) {
    }

    public record TripDetailDto(Long id, Long storeId, String userName, BigDecimal total, Instant purchasedAt,
                                List<TripItemDto> items) {
    }

    /** Resumo de gastos por mercado, para servir de base à próxima compra. */
    public record StoreStatsDto(
            Long storeId,
            int tripCount,
            BigDecimal totalSpent,
            BigDecimal averagePerTrip,
            /* Média das últimas 3 compras: a melhor previsão para a próxima ida. */
            BigDecimal nextTripEstimate,
            BigDecimal lastTripTotal,
            Instant lastTripAt) {
    }

    public record StatsDto(
            BigDecimal spentThisMonth,
            BigDecimal spentLastMonth,
            int tripsThisMonth,
            List<StoreStatsDto> stores) {
    }
}
