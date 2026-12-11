package com.carrinho.list;

import java.math.BigDecimal;
import java.math.RoundingMode;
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

/** Um produto a comprar. Pode estar atribuído a um mercado e ter um preço anotado. */
@Entity
@Table(name = "list_item")
public class ListItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "list_id", nullable = false)
    private ShoppingList list;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, precision = 10, scale = 3)
    private BigDecimal quantity = BigDecimal.ONE;

    /** "un", "kg", "g", "L", "emb" ... */
    @Column(length = 10)
    private String unit;

    /** Mercado onde será comprado; nulo = ainda sem mercado. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id")
    private Store store;

    @Column(nullable = false)
    private boolean checked;

    /** Preço por unidade anotado na calculadora (EUR). */
    @Column(precision = 10, scale = 2)
    private BigDecimal unitPrice;

    /** Tamanho da embalagem (ex.: 500 g, 1,5 L) para calcular o preço por kg/L. Opcional. */
    @Column(precision = 10, scale = 3)
    private BigDecimal packSize;

    /** g, kg, ml ou L (ver PackSize). */
    @Column(length = 4)
    private String packUnit;

    /** Secção da loja escolhida pela família (ex.: "doces"); null = a app adivinha pelo nome. */
    @Column(length = 30)
    private String category;

    /** Marca branca (marca do próprio mercado). Coluna opcional: bases de dados antigas ficam com null = não. */
    private Boolean storeBrand;

    /** Prioritário: essencial nesta compra (marcado no círculo do item). Coluna opcional: null = não. */
    private Boolean priority;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "added_by_id")
    private User addedBy;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    /** quantidade × preço unitário, ou nulo se não houver preço. */
    public BigDecimal lineTotal() {
        if (unitPrice == null) {
            return null;
        }
        return unitPrice.multiply(quantity).setScale(2, RoundingMode.HALF_UP);
    }

    public Long getId() { return id; }
    public ShoppingList getList() { return list; }
    public void setList(ShoppingList list) { this.list = list; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public BigDecimal getQuantity() { return quantity; }
    public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public Store getStore() { return store; }
    public void setStore(Store store) { this.store = store; }
    public boolean isChecked() { return checked; }
    public void setChecked(boolean checked) { this.checked = checked; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public BigDecimal getPackSize() { return packSize; }
    public String getPackUnit() { return packUnit; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public boolean isStoreBrand() { return Boolean.TRUE.equals(storeBrand); }
    public void setStoreBrand(boolean storeBrand) { this.storeBrand = storeBrand; }
    public boolean isPriority() { return Boolean.TRUE.equals(priority); }
    public void setPriority(boolean priority) { this.priority = priority; }
    /** Embalagem (ex.: 500 g) — os dois valores andam sempre juntos. */
    public void setPack(BigDecimal packSize, String packUnit) {
        this.packSize = packSize;
        this.packUnit = packSize != null ? packUnit : null;
    }
    public User getAddedBy() { return addedBy; }
    public void setAddedBy(User addedBy) { this.addedBy = addedBy; }
    public Instant getCreatedAt() { return createdAt; }
}
