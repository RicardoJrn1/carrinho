package com.carrinho.family;

import java.util.List;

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

    public record FamilyDto(Long id, String name, String inviteCode, Long ownerId, List<MemberDto> members) {
    }
}
