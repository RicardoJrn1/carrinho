package com.carrinho.trip;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import com.carrinho.family.Family;
import com.carrinho.group.ListGroup;
import com.carrinho.store.Store;
import com.carrinho.user.User;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/** Uma ida ao mercado já concluída: o que se comprou e quanto se gastou. */
@Entity
@Table(name = "trip")
public class Trip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private Family family;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id")
    private Store store;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    /** Grupo da lista onde se finalizou (ex.: «Viagem»). Nulo em compras antigas ou se o grupo foi apagado. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "group_id")
    private ListGroup listGroup;

    /** O que se pagou: valor das compras + doação. */
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal total = BigDecimal.ZERO;

    /** Soma dos preços dos itens (pode diferir do valor das compras, se foi corrigido pelo talão). Nulo em compras antigas. */
    @Column(precision = 12, scale = 2)
    private BigDecimal itemsTotal;

    /** Doação feita na caixa (ex.: 1 €). Nulo = sem doação. */
    @Column(precision = 10, scale = 2)
    private BigDecimal donation;

    @Column(nullable = false)
    private Instant purchasedAt = Instant.now();

    /** Guardado à parte para listar compras sem carregar os itens. */
    @Column(nullable = false)
    private int itemCount;

    @OneToMany(mappedBy = "trip", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id asc")
    private List<TripItem> items = new ArrayList<>();

    public void addItem(TripItem item) {
        item.setTrip(this);
        items.add(item);
        itemCount = items.size();
    }

    public int getItemCount() { return itemCount; }

    public Long getId() { return id; }
    public Family getFamily() { return family; }
    public void setFamily(Family family) { this.family = family; }
    public Store getStore() { return store; }
    public void setStore(Store store) { this.store = store; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public ListGroup getListGroup() { return listGroup; }
    public void setListGroup(ListGroup listGroup) { this.listGroup = listGroup; }
    public BigDecimal getTotal() { return total; }
    public void setTotal(BigDecimal total) { this.total = total; }
    public BigDecimal getItemsTotal() { return itemsTotal; }
    public void setItemsTotal(BigDecimal itemsTotal) { this.itemsTotal = itemsTotal; }
    public BigDecimal getDonation() { return donation; }
    public void setDonation(BigDecimal donation) { this.donation = donation; }

    /** Valor das compras (sem a doação). */
    public BigDecimal getAmount() {
        return donation != null ? total.subtract(donation) : total;
    }
    public Instant getPurchasedAt() { return purchasedAt; }
    public List<TripItem> getItems() { return items; }
}
