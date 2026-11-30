package com.carrinho.common;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import com.carrinho.family.Family;
import com.carrinho.user.User;
import com.carrinho.user.UserRepository;

/** Acesso ao utilizador autenticado no pedido atual. */
@Component
public class CurrentUser {

    private final UserRepository users;

    public CurrentUser(UserRepository users) {
        this.users = users;
    }

    public User get() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof Long userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Sessão expirada");
        }
        return users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sessão expirada"));
    }

    /** Família do utilizador; falha se ainda não pertencer a nenhuma. */
    public Family family() {
        User user = get();
        Family family = user.getFamily();
        if (family == null) {
            throw new ApiException(HttpStatus.CONFLICT, "Crie ou entre numa família primeiro");
        }
        if (user.isPending()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "O seu pedido para entrar na família aguarda aprovação");
        }
        return family;
    }

    public Long familyId() {
        return family().getId();
    }
}
