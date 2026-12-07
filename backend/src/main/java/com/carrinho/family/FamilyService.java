package com.carrinho.family;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.Comparator;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.common.ApiException;
import com.carrinho.common.CurrentUser;
import com.carrinho.family.FamilyDtos.FamilyDto;
import com.carrinho.family.FamilyDtos.MemberDto;
import com.carrinho.user.User;
import com.carrinho.user.UserDto;
import com.carrinho.user.UserRepository;

/**
 * Família: criar, entrar com código (fica a aguardar aprovação), sair,
 * e — só o responsável — aprovar e remover membros.
 */
@Service
public class FamilyService {

    /** Sem caracteres ambíguos (0/O, 1/I) para ser fácil ditar o código. */
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 6;

    private final FamilyRepository families;
    private final UserRepository users;
    private final CurrentUser currentUser;
    private final SecureRandom random = new SecureRandom();

    public FamilyService(FamilyRepository families, UserRepository users, CurrentUser currentUser) {
        this.families = families;
        this.users = users;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public FamilyDto mine() {
        return toDto(currentUser.family());
    }

    @Transactional
    public UserDto create(String name) {
        User user = currentUser.get();
        rejectCodeOnlyAccounts(user);
        Family family = new Family();
        family.setName(name.trim());
        family.setInviteCode(newInviteCode());
        family.setOwner(user);
        families.save(family);
        user.setFamily(family);
        user.setPending(false);
        return UserDto.from(user);
    }

    /** Pedir para entrar numa família com o código: fica pendente até o responsável aprovar. */
    @Transactional
    public UserDto join(String inviteCode) {
        User user = currentUser.get();
        rejectCodeOnlyAccounts(user);
        Family family = families.findByInviteCodeIgnoreCase(inviteCode.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Código de convite inválido"));
        user.setFamily(family);
        user.setPending(true);
        return UserDto.from(user);
    }

    /** Sair da família (ou cancelar o pedido). Se o responsável sair, passa a responsabilidade a outro membro. */
    @Transactional
    public UserDto leave() {
        User user = currentUser.get();
        if (user.isFamilyLogin()) {
            // Sem família, esta pessoa não teria como voltar a entrar (não tem utilizador nem senha).
            throw ApiException.badRequest("Quem entra com o código da família não pode sair dela. Use «Terminar sessão».");
        }
        Family family = user.getFamily();
        if (family != null && family.isOwner(user)) {
            family.setOwner(chooseOwner(family, user.getId()));
        }
        user.setFamily(null);
        user.setPending(false);
        return UserDto.from(user);
    }

    /** Responsável muda o nome da casa. */
    @Transactional
    public FamilyDto rename(String name) {
        Family family = requireOwnerFamily();
        family.setName(name.trim());
        return toDto(family);
    }

    /** Qualquer membro da família define (ou tira, com null/0) o orçamento mensal. */
    @Transactional
    public FamilyDto setBudget(BigDecimal monthlyBudget) {
        Family family = currentUser.family();
        family.setMonthlyBudget(monthlyBudget == null || monthlyBudget.signum() == 0 ? null : monthlyBudget);
        return toDto(family);
    }

    /** Responsável aprova um pedido para entrar. */
    @Transactional
    public FamilyDto approve(Long memberId) {
        Family family = requireOwnerFamily();
        User member = requireMember(family, memberId);
        member.setPending(false);
        return toDto(family);
    }

    /** Responsável recusa um pedido ou remove um membro. A pessoa perde logo o acesso às listas. */
    @Transactional
    public FamilyDto remove(Long memberId) {
        Family family = requireOwnerFamily();
        User member = requireMember(family, memberId);
        if (family.isOwner(member)) {
            throw ApiException.badRequest("O responsável não se pode remover a si próprio");
        }
        member.setFamily(null);
        member.setPending(false);
        return toDto(family);
    }

    /**
     * Escolhe um novo responsável: o membro aprovado mais antigo com conta (utilizador e senha);
     * se não houver, o membro aprovado mais antigo; senão, ninguém.
     */
    User chooseOwner(Family family, Long excludeUserId) {
        List<User> candidates = users.findByFamilyIdOrderByCreatedAtAscIdAsc(family.getId()).stream()
                .filter(u -> !u.getId().equals(excludeUserId))
                .filter(u -> !u.isPending())
                .toList();
        return candidates.stream()
                .min(Comparator.comparing(User::isFamilyLogin)) // contas com senha primeiro (false < true)
                .orElse(null);
    }

    // ---------- apoio ----------

    private Family requireOwnerFamily() {
        User me = currentUser.get();
        Family family = currentUser.family();
        if (!family.isOwner(me)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Só o responsável da família pode fazer isto");
        }
        return family;
    }

    private User requireMember(Family family, Long memberId) {
        User member = users.findById(memberId).orElseThrow(() -> ApiException.notFound("Membro"));
        if (member.getFamily() == null || !member.getFamily().getId().equals(family.getId())) {
            throw ApiException.notFound("Membro");
        }
        return member;
    }

    /** Contas "só código" pertencem à família onde entraram; não criam nem mudam de família. */
    private static void rejectCodeOnlyAccounts(User user) {
        if (user.isFamilyLogin()) {
            throw ApiException.badRequest("Esta conta entrou com o código da família e não pode criar nem mudar de família");
        }
    }

    private FamilyDto toDto(Family family) {
        var members = users.findByFamilyIdOrderByNameAsc(family.getId()).stream()
                .map(u -> new MemberDto(u.getId(), u.getName(), u.getAvatarColor(), family.isOwner(u), u.isPending(),
                        u.isFamilyLogin()))
                .toList();
        Long ownerId = family.getOwner() != null ? family.getOwner().getId() : null;
        return new FamilyDto(family.getId(), family.getName(), family.getInviteCode(), ownerId,
                family.getMonthlyBudget(), members);
    }

    private String newInviteCode() {
        String code;
        do {
            StringBuilder sb = new StringBuilder(CODE_LENGTH);
            for (int i = 0; i < CODE_LENGTH; i++) {
                sb.append(CODE_ALPHABET.charAt(random.nextInt(CODE_ALPHABET.length())));
            }
            code = sb.toString();
        } while (families.existsByInviteCode(code));
        return code;
    }
}
