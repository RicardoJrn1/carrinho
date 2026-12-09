package com.carrinho.list;

import java.time.Instant;

import com.carrinho.family.Family;
import com.carrinho.group.ListGroup;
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

/** Uma lista de compras partilhada pela família (ex.: "Compras da semana"). */
@Entity
@Table(name = "shopping_list")
public class ShoppingList {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private Family family;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(length = 8)
    private String emoji;

    /** Mercado "principal" da lista: dá o logótipo do ícone e é o mercado sugerido ao adicionar itens. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id")
    private Store store;

    /** Grupo onde a lista está (ex.: «Casa», «Viagem»). Só fica nulo em listas antigas, até ao arranque (ListGroupSync). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "group_id")
    private ListGroup listGroup;

    /**
     * Preços da lista: "ESTIMATED" (preços estimados, de todos) ou "OWN" (os da casa).
     * Nulo = estimados (listas antigas). Ver {@link com.carrinho.price.PriceMode}.
     */
    @Column(length = 10)
    private String priceMode;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public Family getFamily() { return family; }
    public void setFamily(Family family) { this.family = family; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmoji() { return emoji; }
    public void setEmoji(String emoji) { this.emoji = emoji; }
    public Store getStore() { return store; }
    public void setStore(Store store) { this.store = store; }
    public ListGroup getListGroup() { return listGroup; }
    public void setListGroup(ListGroup listGroup) { this.listGroup = listGroup; }
    public String getPriceMode() { return priceMode; }
    public void setPriceMode(String priceMode) { this.priceMode = priceMode; }
    public Instant getCreatedAt() { return createdAt; }
}
