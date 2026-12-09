package com.carrinho.price;

import java.util.List;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.carrinho.common.CurrentUser;
import com.carrinho.price.PriceDtos.PriceSettingsDto;
import com.carrinho.price.PriceDtos.ProductPricesDto;
import com.carrinho.price.PriceService.Source;
import com.carrinho.user.User;
import com.carrinho.user.UserRepository;

@RestController
@RequestMapping("/api/prices")
public class PriceController {

    private final PriceService priceService;
    private final PriceAdmins admins;
    private final UserRepository users;
    private final CurrentUser currentUser;

    public PriceController(PriceService priceService, PriceAdmins admins, UserRepository users, CurrentUser currentUser) {
        this.priceService = priceService;
        this.admins = admins;
        this.users = users;
        this.currentUser = currentUser;
    }

    /**
     * Comparação de preços por produto. "q" filtra pelo nome (também serve para autocompletar).
     * source: "own" (os da casa, predefinido), "estimated" (os estimados) ou "mixed" (os da casa e, onde
     * não houver, o estimado).
     */
    @GetMapping
    public List<ProductPricesDto> comparison(@RequestParam(defaultValue = "") String q,
                                             @RequestParam(defaultValue = "200") int limit,
                                             @RequestParam(defaultValue = "own") String source) {
        return priceService.comparison(Source.parse(source), currentUser.familyId(), q).stream()
                .limit(Math.max(1, Math.min(limit, 500)))
                .toList();
    }

    /** Se o utilizador pode alterar os preços estimados, e quem os gere. */
    @GetMapping("/settings")
    @Transactional(readOnly = true)
    public PriceSettingsDto settings() {
        List<String> managers = users.findByUsernameIn(admins.usernames()).stream()
                .filter(admins::isAdmin)
                .map(User::getName)
                .sorted()
                .toList();
        return new PriceSettingsDto(admins.isAdmin(currentUser.get()), managers);
    }
}
