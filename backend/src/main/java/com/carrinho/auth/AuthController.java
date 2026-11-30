package com.carrinho.auth;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.carrinho.auth.AuthDtos.AuthResponse;
import com.carrinho.auth.AuthDtos.FamilyCodeLoginRequest;
import com.carrinho.auth.AuthDtos.LoginRequest;
import com.carrinho.auth.AuthDtos.RegisterRequest;
import com.carrinho.common.CurrentUser;
import com.carrinho.user.UserDto;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthService authService;
    private final CurrentUser currentUser;

    public AuthController(AuthService authService, CurrentUser currentUser) {
        this.authService = authService;
        this.currentUser = currentUser;
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    /** Entra (ou cria o membro) só com o código da família + nome. */
    @PostMapping("/auth/family")
    public AuthResponse loginWithFamilyCode(@Valid @RequestBody FamilyCodeLoginRequest request) {
        return authService.loginWithFamilyCode(request);
    }

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public UserDto me() {
        return UserDto.from(currentUser.get());
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ok");
    }
}
