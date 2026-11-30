package com.carrinho.auth;

import com.carrinho.user.UserDto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    /** Utilizador: 3 a 30 caracteres — letras, números, ponto, hífen ou underscore. */
    public static final String USERNAME_REGEX = "^[A-Za-z0-9._-]{3,30}$";

    public record RegisterRequest(
            @NotBlank @Pattern(regexp = USERNAME_REGEX,
                    message = "use 3 a 30 letras, números, ponto, hífen ou underscore (sem espaços)") String username,
            @NotBlank @Size(min = 6, max = 100, message = "a senha precisa de pelo menos 6 caracteres") String password) {
    }

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {
    }

    /** Entrar só com o código da família + o nome da pessoa. */
    public record FamilyCodeLoginRequest(
            @NotBlank @Size(max = 12) String inviteCode,
            @NotBlank @Size(max = 40, message = "use no máximo 40 caracteres") String name) {
    }

    public record AuthResponse(String token, UserDto user) {
    }
}
