package com.carrinho.user;

/**
 * familyLogin = entrou com o código da família (nesse caso não tem username).
 * pending = aguarda aprovação do responsável da família (familyOwnerName).
 */
public record UserDto(Long id, String name, String username, String avatarColor, Long familyId, String familyName,
                      boolean familyLogin, boolean pending, String familyOwnerName) {

    public static UserDto from(User user) {
        var family = user.getFamily();
        return new UserDto(
                user.getId(),
                user.getName(),
                user.isFamilyLogin() ? null : user.getUsername(),
                user.getAvatarColor(),
                family != null ? family.getId() : null,
                family != null ? family.getName() : null,
                user.isFamilyLogin(),
                family != null && user.isPending(),
                family != null && family.getOwner() != null ? family.getOwner().getName() : null);
    }
}
