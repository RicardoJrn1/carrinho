package com.carrinho.category;

import java.time.Instant;

import com.carrinho.family.Family;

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
 * Categoria (secção da loja) que a família escolheu para um produto — ex.: "Bolachas Maria" → doces.
 * Quando alguém muda a categoria de um item, fica guardada aqui e passa a valer para esse produto
 * em todas as listas da família (itens novos incluídos). Sem registo, a app adivinha pelo nome.
 */
@Entity
@Table(name = "product_category",
        uniqueConstraints = @UniqueConstraint(name = "uk_product_category", columnNames = {"family_id", "productKey"}))
public class ProductCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private Family family;

    /** Nome normalizado do produto (ver TextUtils.normalize). */
    @Column(nullable = false, length = 120)
    private String productKey;

    /** Id da secção, como no frontend (lib/catalog.js), ex.: "doces". */
    @Column(nullable = false, length = 30)
    private String category;

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    protected ProductCategory() {
    }

    public ProductCategory(Family family, String productKey, String category) {
        this.family = family;
        this.productKey = productKey;
        this.category = category;
    }

    public Long getId() { return id; }
    public String getProductKey() { return productKey; }
    public String getCategory() { return category; }

    public void setCategory(String category) {
        this.category = category;
        this.updatedAt = Instant.now();
    }
}
