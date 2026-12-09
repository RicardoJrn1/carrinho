package com.carrinho.price;

import java.math.BigDecimal;
import java.time.Instant;

import com.carrinho.store.Store;

/**
 * Um preço conhecido de um produto num mercado: da memória da casa ({@link PriceRecord})
 * ou dos preços estimados, mantidos por quem gere os preços ({@link ReferencePrice}).
 */
public interface KnownPrice {

    String getProductKey();

    String getProductName();

    Store getStore();

    BigDecimal getUnitPrice();

    String getUnit();

    BigDecimal getPackSize();

    String getPackUnit();

    boolean isStoreBrand();

    Instant getRecordedAt();
}
