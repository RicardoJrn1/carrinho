package com.carrinho.price;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.user.User;
import com.carrinho.user.UserRepository;

/**
 * Enquanto ainda não houver preços estimados, começa com os que as casas de quem gere os preços
 * já tinham guardado (o mais recente de cada produto em cada mercado predefinido).
 * Corre em cada arranque, mas só faz alguma coisa com a tabela vazia.
 */
@Component
public class ReferencePriceSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ReferencePriceSeeder.class);

    private final ReferencePriceRepository references;
    private final PriceRecordRepository records;
    private final UserRepository users;
    private final PriceAdmins admins;

    public ReferencePriceSeeder(ReferencePriceRepository references, PriceRecordRepository records,
                                UserRepository users, PriceAdmins admins) {
        this.references = references;
        this.records = records;
        this.users = users;
        this.admins = admins;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (references.count() > 0) {
            return;
        }
        List<User> managers = users.findByUsernameIn(admins.usernames()).stream()
                .filter(admins::isAdmin)
                .filter(u -> u.getFamily() != null)
                .toList();
        List<Long> familyIds = managers.stream().map(u -> u.getFamily().getId()).distinct().toList();
        if (familyIds.isEmpty()) {
            return;
        }
        // O mais recente de cada produto em cada mercado (entre as casas de quem gere os preços).
        Map<String, PriceRecord> latest = new LinkedHashMap<>();
        familyIds.stream()
                .flatMap(id -> records.findAllLatestFirst(id).stream())
                .filter(r -> r.getStore() != null && r.getStore().getFamily() == null)
                .sorted(Comparator.comparing(PriceRecord::getRecordedAt).reversed())
                .forEach(r -> latest.putIfAbsent(r.getProductKey() + "|" + r.getStore().getId(), r));

        for (PriceRecord r : latest.values()) {
            User by = managers.stream()
                    .filter(u -> Objects.equals(u.getFamily().getId(), r.getFamily().getId()))
                    .findFirst().orElse(null);
            ReferencePrice price = new ReferencePrice(r.getProductKey(), r.getStore());
            price.update(r.getProductName(), r.getUnitPrice(), r.getUnit(), r.getPackSize(), r.getPackUnit(),
                    r.isStoreBrand(), by, r.getRecordedAt());
            references.save(price);
        }
        log.info("Preços estimados: {} preços copiados das casas de quem gere os preços", latest.size());
    }
}
