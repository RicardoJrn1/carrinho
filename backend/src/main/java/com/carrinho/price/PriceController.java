package com.carrinho.price;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.carrinho.common.CurrentUser;
import com.carrinho.price.PriceDtos.ProductPricesDto;

@RestController
@RequestMapping("/api/prices")
public class PriceController {

    private final PriceService priceService;
    private final CurrentUser currentUser;

    public PriceController(PriceService priceService, CurrentUser currentUser) {
        this.priceService = priceService;
        this.currentUser = currentUser;
    }

    /** Comparação de preços por produto. "q" filtra pelo nome (também serve para autocompletar). */
    @GetMapping
    public List<ProductPricesDto> comparison(@RequestParam(defaultValue = "") String q,
                                             @RequestParam(defaultValue = "200") int limit) {
        return priceService.comparison(currentUser.familyId(), q).stream()
                .limit(Math.max(1, Math.min(limit, 500)))
                .toList();
    }
}
