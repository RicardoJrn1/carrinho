package com.carrinho.family;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.carrinho.family.FamilyDtos.BudgetRequest;
import com.carrinho.family.FamilyDtos.CreateFamilyRequest;
import com.carrinho.family.FamilyDtos.FamilyDto;
import com.carrinho.family.FamilyDtos.JoinFamilyRequest;
import com.carrinho.family.FamilyDtos.RenameFamilyRequest;
import com.carrinho.user.UserDto;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/families")
public class FamilyController {

    private final FamilyService familyService;

    public FamilyController(FamilyService familyService) {
        this.familyService = familyService;
    }

    @GetMapping("/me")
    public FamilyDto mine() {
        return familyService.mine();
    }

    @PostMapping
    public UserDto create(@Valid @RequestBody CreateFamilyRequest request) {
        return familyService.create(request.name());
    }

    @PostMapping("/join")
    public UserDto join(@Valid @RequestBody JoinFamilyRequest request) {
        return familyService.join(request.inviteCode());
    }

    @PostMapping("/leave")
    public UserDto leave() {
        return familyService.leave();
    }

    /** Só o responsável: muda o nome da casa. */
    @PatchMapping("/me")
    public FamilyDto rename(@Valid @RequestBody RenameFamilyRequest request) {
        return familyService.rename(request.name());
    }

    /** Qualquer membro: define o orçamento mensal (null ou 0 tira o orçamento). */
    @PutMapping("/me/budget")
    public FamilyDto budget(@Valid @RequestBody BudgetRequest request) {
        return familyService.setBudget(request.monthlyBudget());
    }

    /** Só o responsável: aprova um pedido para entrar. */
    @PostMapping("/members/{memberId}/approve")
    public FamilyDto approve(@PathVariable Long memberId) {
        return familyService.approve(memberId);
    }

    /** Só o responsável: recusa um pedido ou remove um membro. */
    @DeleteMapping("/members/{memberId}")
    public FamilyDto remove(@PathVariable Long memberId) {
        return familyService.remove(memberId);
    }
}
