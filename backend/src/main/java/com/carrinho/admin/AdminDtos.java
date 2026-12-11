package com.carrinho.admin;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AdminDtos {

    private AdminDtos() {
    }

    /**
     * Números gerais da app (só contagens, sem dados pessoais).
     * users = accountUsers (com utilizador e senha) + codeUsers (entraram só com o código da família).
     * activeFamilies30d: famílias com pelo menos uma compra finalizada nos últimos 30 dias.
     */
    public record StatsDto(
            long users,
            long accountUsers,
            long codeUsers,
            long pendingUsers,
            long usersWithoutFamily,
            long newUsers7d,
            long newUsers30d,
            long families,
            long activeFamilies30d,
            long lists,
            long trips,
            long trips30d,
            Instant generatedAt) {
    }

    /** Máximo de produtos numa importação (uma nota de compras tem bem menos). */
    public static final int MAX_IMPORT = 200;

    /**
     * Um produto de uma nota de compras, já revisto pelo administrador.
     * unit: "un" (ou vazio) = preço de uma unidade/embalagem; "kg" = preço ao quilo (produtos ao peso).
     */
    public record ImportPriceItem(
            @NotBlank @Size(max = 120) String name,
            @NotNull @DecimalMin("0.01") @DecimalMax("99999") BigDecimal unitPrice,
            @Pattern(regexp = "un|kg|g|L|emb") String unit,
            @DecimalMin("0.001") @DecimalMax("99999") BigDecimal packSize,
            @Size(max = 4) String packUnit,
            boolean storeBrand) {
    }

    /** Preços de uma nota de compras para gravar como preços estimados de um mercado. */
    public record ImportPricesRequest(
            @NotNull Long storeId,
            @NotEmpty @Size(max = MAX_IMPORT) List<@Valid ImportPriceItem> items) {
    }

    /** created: produtos novos nos preços estimados; updated: produtos que já tinham preço nesse mercado. */
    public record ImportPricesResult(int created, int updated) {
    }
}
