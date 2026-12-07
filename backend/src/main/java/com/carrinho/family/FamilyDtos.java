package com.carrinho.family;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class FamilyDtos {

    private FamilyDtos() {
    }

    public record CreateFamilyRequest(@NotBlank @Size(max = 80) String name) {
    }

    public record JoinFamilyRequest(@NotBlank @Size(max = 12) String inviteCode) {
    }

    public record RenameFamilyRequest(@NotBlank @Size(max = 80) String name) {
    }

    /** owner = responsável; pending = aguarda aprovação; familyLogin = entrou só com o código + nome. */
    public record MemberDto(Long id, String name, String avatarColor, boolean owner, boolean pending,
                            boolean familyLogin) {
    }

    /** monthlyBudget = null ou 0 → sem orçamento. */
    public record BudgetRequest(@DecimalMin("0") @DecimalMax("999999") BigDecimal monthlyBudget) {
    }

    /** monthlyBudget: orçamento mensal para compras (null se não definido). */
    public record FamilyDto(Long id, String name, String inviteCode, Long ownerId, BigDecimal monthlyBudget,
                            List<MemberDto> members) {
    }
}
