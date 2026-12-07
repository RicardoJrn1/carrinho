package com.carrinho.trip;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.validation.constraints.NotNull;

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

    /** Desfazer uma compra: os itens voltam (riscados) para esta lista. */
    public record UndoCheckoutRequest(@NotNull Long listId) {
    }

    /** Total gasto num mês (month = "2026-12"). */
    public record MonthDto(String month, BigDecimal total, int trips) {
    }

    /**
     * monthlyBudget: orçamento mensal da casa (null se não definido).
     * months: últimos 6 meses, do mais antigo para o atual (inclui meses sem compras, a 0).
     */
    public record StatsDto(
            BigDecimal spentThisMonth,
            BigDecimal spentLastMonth,
            int tripsThisMonth,
            BigDecimal monthlyBudget,
            List<MonthDto> months,
            List<StoreStatsDto> stores) {
    }
}
