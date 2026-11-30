package com.carrinho.store;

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

/**
 * Mercado onde se fazem compras.
 * Mercados com {@code family == null} são globais (Pingo Doce, Continente, ...);
 * os restantes foram criados por uma família (ex.: "Talho do bairro").
 */
@Entity
@Table(name = "store")
public class Store {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String name;

    /** Cor pastel em hex usada nos cartões e etiquetas. */
    @Column(nullable = false, length = 9)
    private String color;

    @Column(length = 8)
    private String emoji;

    @Column(nullable = false)
    private int sortOrder;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "family_id")
    private Family family;

    protected Store() {
    }

    public Store(String name, String color, String emoji, int sortOrder, Family family) {
        this.name = name;
        this.color = color;
        this.emoji = emoji;
        this.sortOrder = sortOrder;
        this.family = family;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getColor() { return color; }
    public String getEmoji() { return emoji; }
    public int getSortOrder() { return sortOrder; }
    public Family getFamily() { return family; }

    /** Um mercado global é visível por todos; um personalizado apenas pela sua família. */
    public boolean isVisibleTo(Long familyId) {
        return family == null || family.getId().equals(familyId);
    }
}
