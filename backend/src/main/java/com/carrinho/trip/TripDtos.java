package com.carrinho.trip;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public final class TripDtos {

    private TripDtos() {
    }

    /**
     * storeId nulo = finalizar os itens riscados que estão "sem mercado".
     * amount: valor das compras, se for diferente da soma dos itens (ex.: corrigido pelo talão). Nulo = a soma.
     * donation: doação feita na caixa (soma ao total pago). Nulo ou 0 = sem doação.
     */
    public record CheckoutRequest(Long storeId,
                                  @DecimalMin("0") @DecimalMax("99999") BigDecimal amount,
                                  @DecimalMin("0") @DecimalMax("9999") BigDecimal donation) {
    }

    /** Corrigir uma compra no histórico. Campos nulos não mudam; donation = 0 tira a doação. */
    public record UpdateTripRequest(@DecimalMin("0") @DecimalMax("99999") BigDecimal amount,
                                    @DecimalMin("0") @DecimalMax("9999") BigDecimal donation) {
    }

    public record TripItemDto(String name, BigDecimal quantity, String unit, BigDecimal unitPrice,
                              BigDecimal lineTotal) {
    }

    /** total = o que se pagou (inclui a doação); groupId = grupo da lista onde se finalizou (nulo nas antigas). */
    public record TripSummaryDto(Long id, Long storeId, String userName, BigDecimal total, BigDecimal donation,
                                 int itemCount, Instant purchasedAt, Long groupId) {
    }

    /**
     * total = o que se pagou; amount = valor das compras (total sem a doação);
     * itemsTotal = soma dos preços dos itens (se amount for diferente, foi corrigido à mão).
     */
    public record TripDetailDto(Long id, Long storeId, String userName, BigDecimal total, BigDecimal amount,
                                BigDecimal itemsTotal, BigDecimal donation, Instant purchasedAt, Long groupId,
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
