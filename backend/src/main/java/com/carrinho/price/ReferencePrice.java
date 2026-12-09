package com.carrinho.price;

import java.math.BigDecimal;
import java.time.Instant;

import com.carrinho.store.Store;
import com.carrinho.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * Preço estimado de um produto num mercado: o mesmo para todos os utilizadores e só alterado por
 * quem gere os preços ({@link PriceAdmins}). Há um por produto e mercado (vale o último).
 * Só para mercados predefinidos (os criados por uma casa só existem para essa casa).
 */
@Entity
@Table(name = "reference_price", uniqueConstraints = @UniqueConstraint(
        name = "uk_reference_price_product_store", columnNames = {"productKey", "store_id"}))
public class ReferencePrice implements KnownPrice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Nome normalizado (ver TextUtils.normalize). */
    @Column(nullable = false, length = 120)
    private String productKey;

    @Column(nullable = false, length = 120)
    private String productName;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "store_id", nullable = false)
    private Store store;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(length = 10)
    private String unit;

    @Column(precision = 10, scale = 3)
    private BigDecimal packSize;

    @Column(length = 4)
    private String packUnit;

    private Boolean storeBrand;

    @Column(nullable = false)
    private Instant recordedAt = Instant.now();

    /** Quem o anotou por último. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "updated_by_id")
    private User updatedBy;

    protected ReferencePrice() {
    }

    public ReferencePrice(String productKey, Store store) {
        this.productKey = productKey;
        this.store = store;
    }

    public void update(String productName, BigDecimal unitPrice, String unit, BigDecimal packSize, String packUnit,
                       boolean storeBrand, User updatedBy, Instant recordedAt) {
        this.productName = productName;
        this.unitPrice = unitPrice;
        this.unit = unit;
        this.packSize = packSize;
        this.packUnit = packSize != null ? packUnit : null;
        this.storeBrand = storeBrand;
        this.updatedBy = updatedBy;
        this.recordedAt = recordedAt != null ? recordedAt : Instant.now();
    }

    public Long getId() { return id; }
    @Override public String getProductKey() { return productKey; }
    @Override public String getProductName() { return productName; }
    @Override public Store getStore() { return store; }
    @Override public BigDecimal getUnitPrice() { return unitPrice; }
    @Override public String getUnit() { return unit; }
    @Override public BigDecimal getPackSize() { return packSize; }
    @Override public String getPackUnit() { return packUnit; }
    @Override public boolean isStoreBrand() { return Boolean.TRUE.equals(storeBrand); }
    @Override public Instant getRecordedAt() { return recordedAt; }
    public User getUpdatedBy() { return updatedBy; }
}
