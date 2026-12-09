package com.carrinho.price;

import java.math.BigDecimal;
import java.time.Instant;

import com.carrinho.family.Family;
import com.carrinho.store.Store;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Preço pago por um produto num mercado, numa data.
 * É a "memória" da calculadora: serve para estimar o custo da próxima compra
 * e comparar preços entre mercados.
 */
@Entity
@Table(name = "price_record", indexes = @Index(name = "idx_price_family_product", columnList = "family_id, productKey"))
public class PriceRecord implements KnownPrice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private Family family;

    /** Nome normalizado (ver TextUtils.normalize) usado para agrupar. */
    @Column(nullable = false, length = 120)
    private String productKey;

    /** Nome tal como foi escrito, para mostrar. */
    @Column(nullable = false, length = 120)
    private String productName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id")
    private Store store;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(length = 10)
    private String unit;

    /** Embalagem (ex.: 500 g), para o preço por kg/L. Opcional. */
    @Column(precision = 10, scale = 3)
    private BigDecimal packSize;

    @Column(length = 4)
    private String packUnit;

    /** O preço é da marca branca (marca do mercado). Opcional: null = não. */
    private Boolean storeBrand;

    @Column(nullable = false)
    private Instant recordedAt = Instant.now();

    protected PriceRecord() {
    }

    public PriceRecord(Family family, String productKey, String productName, Store store,
                       BigDecimal unitPrice, String unit, BigDecimal packSize, String packUnit, boolean storeBrand) {
        this.family = family;
        this.productKey = productKey;
        this.productName = productName;
        this.store = store;
        this.unitPrice = unitPrice;
        this.unit = unit;
        this.packSize = packSize;
        this.packUnit = packSize != null ? packUnit : null;
        this.storeBrand = storeBrand;
    }

    /** Atualiza este registo com um preço novo (ex.: corrigir um engano no mesmo dia). */
    public void update(String productName, BigDecimal unitPrice, String unit, BigDecimal packSize, String packUnit,
                       boolean storeBrand) {
        this.productName = productName;
        this.unitPrice = unitPrice;
        this.unit = unit;
        this.packSize = packSize;
        this.packUnit = packSize != null ? packUnit : null;
        this.storeBrand = storeBrand;
        this.recordedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Family getFamily() { return family; }
    public String getProductKey() { return productKey; }
    public String getProductName() { return productName; }
    public Store getStore() { return store; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public String getUnit() { return unit; }
    public BigDecimal getPackSize() { return packSize; }
    public String getPackUnit() { return packUnit; }
    public boolean isStoreBrand() { return Boolean.TRUE.equals(storeBrand); }
    public Instant getRecordedAt() { return recordedAt; }
}
