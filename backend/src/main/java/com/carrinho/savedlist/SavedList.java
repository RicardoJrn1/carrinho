package com.carrinho.savedlist;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import com.carrinho.family.Family;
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

/**
 * "Lista base" guardada pela família para um mercado (ou "sem preferência" quando store == null).
 * Há no máximo uma por mercado: guardar outra vez substitui os itens (vale sempre a última).
 * Ao criar uma lista nova desse mercado, a app pergunta se quer começar com estes itens.
 */
@Entity
@Table(name = "saved_list")
public class SavedList {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private Family family;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id")
    private Store store;

    /** Nome da lista de onde foi guardada (para mostrar). */
    @Column(nullable = false, length = 80)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "saved_by_id")
    private User savedBy;

    @Column(nullable = false)
    private Instant savedAt = Instant.now();

    @OneToMany(mappedBy = "savedList", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position asc")
    private List<SavedListItem> items = new ArrayList<>();

    /** Substitui todos os itens (guardar de novo = a última lista passa a valer). */
    public void replaceItems(List<SavedListItem> newItems) {
        items.clear();
        for (SavedListItem item : newItems) {
            item.setSavedList(this);
            items.add(item);
        }
        savedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Family getFamily() { return family; }
    public void setFamily(Family family) { this.family = family; }
    public Store getStore() { return store; }
    public void setStore(Store store) { this.store = store; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public User getSavedBy() { return savedBy; }
    public void setSavedBy(User savedBy) { this.savedBy = savedBy; }
    public Instant getSavedAt() { return savedAt; }
    public List<SavedListItem> getItems() { return items; }
}
