package com.carrinho.family;

import java.math.BigDecimal;
import java.time.Instant;

import com.carrinho.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Uma casa/família: partilha listas, mercados personalizados e histórico de compras. */
@Entity
@Table(name = "family")
public class Family {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String name;

    /** Código curto que outros membros usam para entrar na família. */
    @Column(nullable = false, unique = true, length = 12)
    private String inviteCode;

    /** Responsável: quem criou a família. Aprova e remove membros. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id")
    private User owner;

    /** Orçamento mensal da casa para compras (opcional). */
    @Column(precision = 10, scale = 2)
    private BigDecimal monthlyBudget;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getInviteCode() { return inviteCode; }
    public void setInviteCode(String inviteCode) { this.inviteCode = inviteCode; }
    public User getOwner() { return owner; }
    public void setOwner(User owner) { this.owner = owner; }
    public boolean isOwner(User user) { return owner != null && owner.getId().equals(user.getId()); }
    public Instant getCreatedAt() { return createdAt; }
    public BigDecimal getMonthlyBudget() { return monthlyBudget; }
    public void setMonthlyBudget(BigDecimal monthlyBudget) { this.monthlyBudget = monthlyBudget; }
}
