package com.carrinho.trip;

import java.math.BigDecimal;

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
@Table(name = "trip_item")
public class TripItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, precision = 10, scale = 3)
    private BigDecimal quantity;

    @Column(length = 10)
    private String unit;

    @Column(precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(precision = 12, scale = 2)
    private BigDecimal lineTotal;

    /** Embalagem (ex.: 500 g), para poder repor o item ao desfazer a compra. */
    @Column(precision = 10, scale = 3)
    private BigDecimal packSize;

    @Column(length = 4)
    private String packUnit;

    protected TripItem() {
    }

    public TripItem(String name, BigDecimal quantity, String unit, BigDecimal unitPrice, BigDecimal lineTotal,
                    BigDecimal packSize, String packUnit) {
        this.name = name;
        this.quantity = quantity;
        this.unit = unit;
        this.unitPrice = unitPrice;
        this.lineTotal = lineTotal;
        this.packSize = packSize;
        this.packUnit = packUnit;
    }

    public Long getId() { return id; }
    public Trip getTrip() { return trip; }
    void setTrip(Trip trip) { this.trip = trip; }
    public String getName() { return name; }
    public BigDecimal getQuantity() { return quantity; }
    public String getUnit() { return unit; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public BigDecimal getLineTotal() { return lineTotal; }
    public BigDecimal getPackSize() { return packSize; }
    public String getPackUnit() { return packUnit; }
}
