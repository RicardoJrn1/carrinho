package com.carrinho.user;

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

@Entity
@Table(name = "app_user")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String name;

    /** Nome de utilizador usado no login (guardado em minúsculas, único). */
    @Column(nullable = false, unique = true, length = 30)
    private String username;

    @Column(nullable = false)
    private String passwordHash;

    /** Cor pastel do avatar (hex), escolhida ao criar a conta. */
    @Column(length = 9)
    private String avatarColor;

    /** Família/casa a que o utilizador pertence. Pode ser nula logo após o registo. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "family_id")
    private Family family;

    /**
     * true = entrou com o código da família + nome (não tem utilizador nem senha próprios).
     * Coluna opcional para funcionar também em bases de dados já existentes (nulo = false).
     */
    @Column(name = "family_login")
    private Boolean familyLogin;

    /**
     * true = pediu para entrar na família (com o código) e aguarda aprovação do responsável.
     * Enquanto estiver pendente não vê as listas. Nulo = aprovado (bases de dados antigas).
     */
    @Column(name = "pending_approval")
    private Boolean pendingApproval;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getAvatarColor() { return avatarColor; }
    public void setAvatarColor(String avatarColor) { this.avatarColor = avatarColor; }
    public Family getFamily() { return family; }
    public void setFamily(Family family) { this.family = family; }
    public boolean isFamilyLogin() { return Boolean.TRUE.equals(familyLogin); }
    public void setFamilyLogin(boolean familyLogin) { this.familyLogin = familyLogin; }
    public boolean isPending() { return Boolean.TRUE.equals(pendingApproval); }
    public void setPending(boolean pending) { this.pendingApproval = pending; }
    public Instant getCreatedAt() { return createdAt; }
}
