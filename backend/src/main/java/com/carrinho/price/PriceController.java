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

@RestController
@RequestMapping("/api/prices")
public class PriceController {

    private final PriceService priceService;
    private final PriceAdmins admins;
    private final CurrentUser currentUser;

    public PriceController(PriceService priceService, PriceAdmins admins, CurrentUser currentUser) {
        this.priceService = priceService;
        this.admins = admins;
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

    /** Se o utilizador é administrador (pode alterar os preços estimados). Os nomes dos administradores não saem daqui. */
    @GetMapping("/settings")
    @Transactional(readOnly = true)
    public PriceSettingsDto settings() {
        return new PriceSettingsDto(admins.isAdmin(currentUser.get()));
    }
}
