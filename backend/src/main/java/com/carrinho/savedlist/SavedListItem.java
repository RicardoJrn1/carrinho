package com.carrinho.savedlist;

import java.math.BigDecimal;

import com.carrinho.store.Store;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "saved_list_item")
public class SavedListItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "saved_list_id", nullable = false)
    private SavedList savedList;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, precision = 10, scale = 3)
    private BigDecimal quantity;

    @Column(length = 10)
    private String unit;

    /** Só usado em listas "sem preferência": o mercado de cada item. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id")
    private Store store;

    @Column(nullable = false)
    private int position;

    protected SavedListItem() {
    }

    public SavedListItem(String name, BigDecimal quantity, String unit, Store store, int position) {
        this.name = name;
        this.quantity = quantity;
        this.unit = unit;
        this.store = store;
        this.position = position;
    }

    public Long getId() { return id; }
    void setSavedList(SavedList savedList) { this.savedList = savedList; }
    public String getName() { return name; }
    public BigDecimal getQuantity() { return quantity; }
    public String getUnit() { return unit; }
    public Store getStore() { return store; }
    public int getPosition() { return position; }
}
