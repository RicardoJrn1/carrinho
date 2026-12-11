package com.carrinho.admin;

import java.time.Duration;
import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.admin.AdminDtos.ImportPriceItem;
import com.carrinho.admin.AdminDtos.ImportPricesRequest;
import com.carrinho.admin.AdminDtos.ImportPricesResult;
import com.carrinho.admin.AdminDtos.StatsDto;
import com.carrinho.common.ApiException;
import com.carrinho.common.CurrentUser;
import com.carrinho.price.PackSize;
import com.carrinho.price.PriceAdmins;
import com.carrinho.price.PriceService;
import com.carrinho.store.Store;
import com.carrinho.store.StoreRepository;
import com.carrinho.user.User;

import jakarta.persistence.EntityManager;

/**
 * Página de administração, só para os administradores (os mesmos que gerem os preços estimados: PRICE_ADMINS):
 * números gerais da app e importação de preços estimados a partir de notas de compras.
 */
@Service
public class AdminService {

    private final EntityManager em;
    private final CurrentUser currentUser;
    private final PriceAdmins admins;
    private final PriceService prices;
    private final StoreRepository stores;

    public AdminService(EntityManager em, CurrentUser currentUser, PriceAdmins admins, PriceService prices,
                        StoreRepository stores) {
        this.em = em;
        this.currentUser = currentUser;
        this.admins = admins;
        this.prices = prices;
        this.stores = stores;
    }

    @Transactional(readOnly = true)
    public StatsDto stats() {
        requireAdmin();
        Instant now = Instant.now();
        Instant days7 = now.minus(Duration.ofDays(7));
        Instant days30 = now.minus(Duration.ofDays(30));

        long users = count("select count(u) from User u");
        long codeUsers = count("select count(u) from User u where u.familyLogin = true");
        return new StatsDto(
                users,
                users - codeUsers,
                codeUsers,
                count("select count(u) from User u where u.pendingApproval = true"),
                count("select count(u) from User u where u.family is null"),
                countSince("select count(u) from User u where u.createdAt >= :since", days7),
                countSince("select count(u) from User u where u.createdAt >= :since", days30),
                count("select count(f) from Family f"),
                countSince("select count(distinct t.family.id) from Trip t where t.purchasedAt >= :since", days30),
                count("select count(l) from ShoppingList l"),
                count("select count(t) from Trip t"),
                countSince("select count(t) from Trip t where t.purchasedAt >= :since", days30),
                now);
    }

    /**
     * Grava os preços de uma nota de compras (já revistos) como preços estimados de um mercado.
     * Produtos que já tinham preço nesse mercado ficam com o novo; tudo numa só transação.
     */
    @Transactional
    public ImportPricesResult importPrices(ImportPricesRequest request) {
        User admin = requireAdmin();
        Store store = stores.findById(request.storeId()).orElseThrow(() -> ApiException.notFound("Mercado"));
        if (store.getFamily() != null) {
            throw ApiException.badRequest("Os preços estimados são só para os mercados da app");
        }
        int created = 0;
        int updated = 0;
        for (ImportPriceItem item : request.items()) {
            PackSize.validate(item.packSize(), item.packUnit());
            String unit = item.unit() == null || item.unit().isBlank() ? "un" : item.unit();
            if (prices.importReference(admin, item.name(), store, item.unitPrice(), unit, item.packSize(),
                    item.packUnit(), item.storeBrand())) {
                created++;
            } else {
                updated++;
            }
        }
        return new ImportPricesResult(created, updated);
    }

    private User requireAdmin() {
        User user = currentUser.get();
        if (!admins.isAdmin(user)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Só os administradores podem ver isto");
        }
        return user;
    }

    private long count(String jpql) {
        return em.createQuery(jpql, Long.class).getSingleResult();
    }

    private long countSince(String jpql, Instant since) {
        return em.createQuery(jpql, Long.class).setParameter("since", since).getSingleResult();
    }
}
