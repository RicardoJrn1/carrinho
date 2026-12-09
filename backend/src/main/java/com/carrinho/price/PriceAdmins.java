package com.carrinho.price;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.carrinho.user.User;

/**
 * Quem gere os preços estimados (iguais para todos os utilizadores): os nomes de utilizador em
 * {@code app.price-admins} (variável PRICE_ADMINS, separados por vírgulas). Só eles os alteram.
 */
@Component
public class PriceAdmins {

    private final Set<String> usernames;

    public PriceAdmins(@Value("${app.price-admins:ricardo,fabricio}") String usernames) {
        this.usernames = Arrays.stream(usernames.split(","))
                .map(u -> u.trim().toLowerCase(Locale.ROOT))
                .filter(u -> !u.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
    }

    /** Quem entrou só com o código da família não tem utilizador próprio: nunca gere preços. */
    public boolean isAdmin(User user) {
        return user != null && !user.isFamilyLogin() && user.getUsername() != null
                && usernames.contains(user.getUsername().toLowerCase(Locale.ROOT));
    }

    public List<String> usernames() {
        return usernames.stream().sorted().toList();
    }
}
