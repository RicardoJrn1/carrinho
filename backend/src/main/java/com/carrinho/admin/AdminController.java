package com.carrinho.admin;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.carrinho.admin.AdminDtos.ImportPricesRequest;
import com.carrinho.admin.AdminDtos.ImportPricesResult;
import com.carrinho.admin.AdminDtos.StatsDto;

import jakarta.validation.Valid;

/** Administração da app (só para os administradores: 403 para os outros). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    /** Quantos utilizadores, famílias, listas e compras há. */
    @GetMapping("/stats")
    public StatsDto stats() {
        return adminService.stats();
    }

    /** Preços de uma nota de compras → preços estimados de um mercado. */
    @PostMapping("/prices")
    public ImportPricesResult importPrices(@Valid @RequestBody ImportPricesRequest request) {
        return adminService.importPrices(request);
    }
}
