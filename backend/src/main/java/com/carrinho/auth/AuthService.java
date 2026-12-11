package com.carrinho.auth;

import java.security.SecureRandom;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.auth.AuthDtos.AuthResponse;
import com.carrinho.auth.AuthDtos.FamilyCodeLoginRequest;
import com.carrinho.auth.AuthDtos.LoginRequest;
import com.carrinho.auth.AuthDtos.RegisterRequest;
import com.carrinho.common.ApiException;
import com.carrinho.common.TextUtils;
import com.carrinho.family.Family;
import com.carrinho.family.FamilyRepository;
import com.carrinho.user.User;
import com.carrinho.user.UserDto;
import com.carrinho.user.UserRepository;

/**
 * Duas formas de entrar:
 *  1. utilizador + senha (contas normais, criadas em "Criar conta");
 *  2. código da família + nome (membros sem senha; o código funciona como a "senha da família").
 */
@Service
public class AuthService {

    private static final List<String> AVATAR_COLORS = List.of(
            "#F9C6C9", "#FCE1A8", "#BFE3C6", "#BCD6F2", "#D9C8F0", "#FBD2B5", "#C4EBE3");

    /** Utilizadores internos dos membros por código começam por "~" — nunca colidem com um username normal. */
    private static final String INTERNAL_PREFIX = "~";
    private static final String INTERNAL_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

    private final UserRepository users;
    private final FamilyRepository families;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SecureRandom random = new SecureRandom();

    public AuthService(UserRepository users, FamilyRepository families, PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.users = users;
        this.families = families;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String username = request.username().trim().toLowerCase();
        if (users.existsByUsernameIgnoreCase(username)) {
            throw new ApiException(HttpStatus.CONFLICT, "Este nome de utilizador já está em uso");
        }
        User user = new User();
        user.setName(username); // nome mostrado na app (avatar, "adicionado por")
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setAvatarColor(randomAvatarColor());
        users.save(user);
        return issue(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = users.findByUsernameIgnoreCase(request.username().trim())
                .filter(u -> !u.isFamilyLogin())
                .filter(u -> passwordEncoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> new BadCredentialsException("invalid"));
        return issue(user);
    }

    /**
     * Entra com o código da família + nome.
     *  - Se já existe um membro "por código" com esse nome (sem diferenciar maiúsculas/acentos), entra nessa conta.
     *  - Se não existe, cria o membro e junta-o à família.
     *  - Se o nome pertence a uma conta com senha, recusa (para não contornar a senha dessa pessoa).
     */
    @Transactional
    public AuthResponse loginWithFamilyCode(FamilyCodeLoginRequest request) {
        Family family = families.findByInviteCodeIgnoreCase(request.inviteCode().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Código da família inválido"));

        String name = request.name().trim().replaceAll("\\s+", " ");
        String key = TextUtils.normalize(name);
        if (key.isEmpty()) {
            throw ApiException.badRequest("Escreva o seu nome");
        }

        User existing = users.findByFamilyIdOrderByNameAsc(family.getId()).stream()
                .filter(u -> TextUtils.normalize(u.getName()).equals(key))
                .findFirst()
                .orElse(null);

        if (existing != null) {
            if (!existing.isFamilyLogin()) {
                throw new ApiException(HttpStatus.CONFLICT, "Já existe na família alguém chamado '" + existing.getName()
                        + "' que entra com utilizador e senha. Entre com utilizador e senha, ou use outro nome.");
            }
            return issue(existing);
        }

        User user = new User();
        user.setName(name);
        user.setUsername(newInternalUsername());
        user.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString())); // senha impossível de usar
        user.setAvatarColor(randomAvatarColor());
        user.setFamily(family);
        user.setFamilyLogin(true);
        user.setPending(true); // o responsável da família tem de aprovar
        users.save(user);
        return issue(user);
    }

    private AuthResponse issue(User user) {
        return new AuthResponse(jwtService.generate(user.getId()), UserDto.from(user));
    }

    private String randomAvatarColor() {
        return AVATAR_COLORS.get(random.nextInt(AVATAR_COLORS.size()));
    }

    private String newInternalUsername() {
        String candidate;
        do {
            StringBuilder sb = new StringBuilder(INTERNAL_PREFIX);
            for (int i = 0; i < 12; i++) {
                sb.append(INTERNAL_ALPHABET.charAt(random.nextInt(INTERNAL_ALPHABET.length())));
            }
            candidate = sb.toString();
        } while (users.existsByUsernameIgnoreCase(candidate));
        return candidate;
    }
}
