package com.carrinho.group;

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

/**
 * Grupo de listas da família (ex.: «Casa», «Viagem»): uma pasta onde ficam as listas.
 * Cada grupo é separado: itens "sem preferência", avisos de item repetido e o total do carrinho
 * só juntam as listas do mesmo grupo, e cada grupo tem as suas listas base (uma por mercado).
 * Até {@link GroupService#MAX_GROUPS} por família.
 */
@Entity
@Table(name = "list_group")
public class ListGroup {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private Family family;

    @Column(nullable = false, length = 40)
    private String name;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    protected ListGroup() {
    }

    public ListGroup(Family family, String name) {
        this.family = family;
        this.name = name;
    }

    public Long getId() { return id; }
    public Family getFamily() { return family; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Instant getCreatedAt() { return createdAt; }
}
