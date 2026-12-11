package com.carrinho.price;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.common.ApiException;
import com.carrinho.common.TextUtils;
import com.carrinho.family.Family;
import com.carrinho.list.ShoppingList;
import com.carrinho.price.PriceDtos.Estimate;
import com.carrinho.price.PriceDtos.ProductPricesDto;
import com.carrinho.price.PriceDtos.StorePriceDto;
import com.carrinho.store.Store;
import com.carrinho.user.User;

/**
 * Preços dos produtos. Há duas "memórias":
 *  - a da casa ({@link PriceRecord}), com histórico;
 *  - os preços estimados ({@link ReferencePrice}), iguais para todos e só alterados por quem gere os preços.
 * Cada lista escolhe qual usa ({@link PriceMode}).
 */
@Service
public class PriceService {

    /** Dentro deste tempo, um preço novo corrige o anterior em vez de criar outro registo. */
    private static final Duration SAME_VISIT = Duration.ofHours(12);

    /** Que preços mostrar na comparação de preços. */
    public enum Source {
        /** Só os preços estimados. */
        ESTIMATED,
        /** Só os da casa. */
        OWN,
        /** Os da casa e, nos mercados onde a casa não tem preço, o estimado (listas com "os nossos preços"). */
        MIXED;

        public static Source parse(String value) {
            if (value == null) {
                return OWN;
            }
            return switch (value.trim().toLowerCase()) {
                case "estimated" -> ESTIMATED;
                case "mixed" -> MIXED;
                default -> OWN;
            };
        }

        public static Source of(ShoppingList list) {
            return PriceMode.of(list) == PriceMode.OWN ? MIXED : ESTIMATED;
        }
    }

    private final PriceRecordRepository records;
    private final ReferencePriceRepository references;
    private final PriceAdmins admins;
    private final TypicalPrices typical;

    public PriceService(PriceRecordRepository records, ReferencePriceRepository references, PriceAdmins admins,
                        TypicalPrices typical) {
        this.records = records;
        this.references = references;
        this.admins = admins;
        this.typical = typical;
    }

    // ---------- Guardar ----------

    /**
     * Guarda o preço de um produto num mercado (ao anotar o preço de um item e ao finalizar a compra),
     * conforme a lista:
     *  - "os nossos preços" → fica na memória da casa;
     *  - "preços estimados" → atualiza o preço estimado (de todos), só se quem anota gere os preços;
     *    os outros não mudam nada (o preço fica só no item).
     * Sem mercado não guarda — o preço é sempre de um mercado.
     */
    @Transactional
    public void remember(ShoppingList list, User actor, String productName, Store store, BigDecimal unitPrice,
                         String unit, BigDecimal packSize, String packUnit, boolean storeBrand) {
        if (store == null || unitPrice == null) {
            return;
        }
        String key = TextUtils.normalize(productName);
        if (key.isEmpty()) {
            return;
        }
        if (PriceMode.of(list) == PriceMode.OWN) {
            rememberOwn(list.getFamily(), key, productName, store, unitPrice, unit, packSize, packUnit, storeBrand);
        } else if (admins.isAdmin(actor)) {
            if (store.getFamily() == null) {
                rememberReference(actor, key, productName, store, unitPrice, unit, packSize, packUnit, storeBrand);
            } else {
                // Mercado criado só por esta casa: não faz sentido nos preços de todos.
                rememberOwn(list.getFamily(), key, productName, store, unitPrice, unit, packSize, packUnit, storeBrand);
            }
        }
    }

    /**
     * Memória da casa:
     *  - mesmo preço que o último: só atualiza a data;
     *  - preço diferente no mesmo dia (ex.: corrigir um engano): substitui o último;
     *  - preço diferente noutro dia: cria um registo novo (fica o histórico).
     */
    private void rememberOwn(Family family, String key, String productName, Store store, BigDecimal unitPrice,
                             String unit, BigDecimal packSize, String packUnit, boolean storeBrand) {
        Optional<PriceRecord> last = records
                .findFirstByFamilyIdAndProductKeyAndStoreIdOrderByRecordedAtDesc(family.getId(), key, store.getId());
        if (last.isPresent()) {
            PriceRecord r = last.get();
            boolean same = sameUnit(r.getUnit(), unit) && r.getUnitPrice().compareTo(unitPrice) == 0
                    && PackSize.same(r.getPackSize(), r.getPackUnit(), packSize, packUnit)
                    && r.isStoreBrand() == storeBrand;
            boolean recent = r.getRecordedAt().isAfter(Instant.now().minus(SAME_VISIT));
            if (same || recent) {
                r.update(productName, unitPrice, unit, packSize, packUnit, storeBrand);
                return;
            }
        }
        records.save(new PriceRecord(family, key, productName, store, unitPrice, unit, packSize, packUnit, storeBrand));
    }

    /** Preço estimado: um por produto e mercado (o último anotado). */
    private void rememberReference(User actor, String key, String productName, Store store, BigDecimal unitPrice,
                                   String unit, BigDecimal packSize, String packUnit, boolean storeBrand) {
        ReferencePrice price = references.findByProductKeyAndStoreId(key, store.getId())
                .orElseGet(() -> new ReferencePrice(key, store));
        price.update(productName, unitPrice, unit, packSize, packUnit, storeBrand, actor, Instant.now());
        references.save(price);
    }

    /**
     * Grava um preço estimado vindo de uma nota de compras (importação na Administração).
     * Quem chama já confirmou que é administrador e que o mercado é dos predefinidos.
     * Devolve true se o produto ainda não tinha preço estimado nesse mercado.
     */
    @Transactional
    public boolean importReference(User actor, String productName, Store store, BigDecimal unitPrice, String unit,
                                   BigDecimal packSize, String packUnit, boolean storeBrand) {
        String key = TextUtils.normalize(productName);
        if (key.isEmpty()) {
            throw ApiException.badRequest("Nome do produto inválido: " + productName);
        }
        boolean created = references.findByProductKeyAndStoreId(key, store.getId()).isEmpty();
        rememberReference(actor, key, productName.trim(), store, unitPrice, unit, packSize, packUnit, storeBrand);
        return created;
    }

    /** Quem gere os preços estimados (pode alterá-los). */
    public boolean isAdmin(User user) {
        return admins.isAdmin(user);
    }

    // ---------- Consultar ----------

    /** Último preço de um produto num mercado, para preencher um item novo (conforme a lista). */
    @Transactional(readOnly = true)
    public Optional<KnownPrice> lastAt(ShoppingList list, String productName, Long storeId) {
        if (storeId == null) {
            return Optional.empty();
        }
        String key = TextUtils.normalize(productName);
        if (PriceMode.of(list) == PriceMode.OWN) {
            Optional<PriceRecord> own = records
                    .findFirstByFamilyIdAndProductKeyAndStoreIdOrderByRecordedAtDesc(list.getFamily().getId(), key, storeId);
            if (own.isPresent()) {
                return Optional.of(own.get());
            }
        }
        return references.findByProductKeyAndStoreId(key, storeId).map(p -> p);
    }

    /** "un" e sem unidade são a mesma coisa. */
    public static boolean sameUnit(String a, String b) {
        return Objects.equals(a == null ? "un" : a, b == null ? "un" : b);
    }

    /**
     * Prepara estimativas para vários produtos de uma só vez (conforme a lista).
     * Prioridade: preço no mesmo mercado; senão, o último preço em qualquer mercado;
     * sem nenhum preço guardado, o preço médio do produto ({@link TypicalPrices}).
     */
    @Transactional(readOnly = true)
    public EstimateLookup lookup(ShoppingList list, Collection<String> productNames) {
        List<String> keys = productNames.stream().map(TextUtils::normalize).distinct().toList();
        if (keys.isEmpty()) {
            return new EstimateLookup(Map.of(), Map.of(), typical);
        }
        Map<String, List<KnownPrice>> estimated = groupByKey(references.findLatestFirst(keys));
        if (PriceMode.of(list) == PriceMode.OWN) {
            return new EstimateLookup(groupByKey(records.findLatestFirst(list.getFamily().getId(), keys)), estimated,
                    typical);
        }
        return new EstimateLookup(estimated, Map.of(), typical);
    }

    /** Lista de produtos com o último preço em cada mercado. */
    @Transactional(readOnly = true)
    public List<ProductPricesDto> comparison(Source source, Long familyId, String query) {
        String q = TextUtils.normalize(query);
        Map<String, List<KnownPrice>> byKey = new LinkedHashMap<>();
        if (source != Source.ESTIMATED) {
            for (PriceRecord record : records.findAllLatestFirst(familyId)) {
                if (q.isEmpty() || record.getProductKey().contains(q)) {
                    byKey.computeIfAbsent(record.getProductKey(), k -> new ArrayList<>()).add(record);
                }
            }
        }
        if (source != Source.OWN) {
            // Depois dos da casa: nos mercados onde a casa já tem preço, vale o da casa.
            for (ReferencePrice price : references.findAllLatestFirst()) {
                if (q.isEmpty() || price.getProductKey().contains(q)) {
                    byKey.computeIfAbsent(price.getProductKey(), k -> new ArrayList<>()).add(price);
                }
            }
        }
        return byKey.values().stream().map(PriceService::toProductPrices).toList();
    }

    private static Map<String, List<KnownPrice>> groupByKey(List<? extends KnownPrice> latestFirst) {
        Map<String, List<KnownPrice>> byKey = new LinkedHashMap<>();
        for (KnownPrice p : latestFirst) {
            byKey.computeIfAbsent(p.getProductKey(), k -> new ArrayList<>()).add(p);
        }
        return byKey;
    }

    private static ProductPricesDto toProductPrices(List<KnownPrice> prices) {
        KnownPrice newest = prices.stream().max(Comparator.comparing(KnownPrice::getRecordedAt)).orElseThrow();
        // Mantém só um preço por mercado: o primeiro (os da casa vêm antes dos estimados; cada grupo do mais recente).
        Map<Long, StorePriceDto> perStore = new LinkedHashMap<>();
        for (KnownPrice r : prices) {
            Long storeId = r.getStore() != null ? r.getStore().getId() : null;
            BigDecimal perBase = PackSize.pricePerBase(r.getUnitPrice(), r.getUnit(), r.getPackSize(), r.getPackUnit());
            perStore.putIfAbsent(storeId, new StorePriceDto(storeId, r.getUnitPrice(), r.getUnit(), r.getPackSize(),
                    r.getPackUnit(), perBase, perBase != null ? PackSize.baseUnit(r.getUnit(), r.getPackUnit()) : null,
                    r.isStoreBrand(), r.getRecordedAt(), r instanceof ReferencePrice));
        }
        List<StorePriceDto> list = new ArrayList<>(perStore.values());
        List<StorePriceDto> withStore = list.stream().filter(p -> p.storeId() != null).toList();
        // Se todos têm preço por kg/L (na mesma medida), compara por aí: embalagens de tamanhos diferentes.
        boolean byBase = withStore.size() > 1
                && withStore.stream().allMatch(p -> p.pricePerBase() != null)
                && withStore.stream().map(StorePriceDto::baseUnit).distinct().count() == 1;
        Comparator<StorePriceDto> order = byBase
                ? Comparator.comparing(StorePriceDto::pricePerBase)
                : Comparator.comparing(StorePriceDto::unitPrice);
        Long cheapest = list.size() < 2 ? null : withStore.stream()
                .min(order)
                .map(StorePriceDto::storeId)
                .orElse(null);
        return new ProductPricesDto(newest.getProductKey(), newest.getProductName(), list, cheapest,
                newest.getRecordedAt());
    }

    /** Resultado de {@link #lookup}: responde a estimativas em memória (primeiro "primary", depois "fallback"). */
    public static final class EstimateLookup {

        private final Map<String, List<KnownPrice>> primary;
        private final Map<String, List<KnownPrice>> fallback;
        private final TypicalPrices typical;

        EstimateLookup(Map<String, List<KnownPrice>> primary, Map<String, List<KnownPrice>> fallback,
                       TypicalPrices typical) {
            this.primary = primary;
            this.fallback = fallback;
            this.typical = typical;
        }

        /**
         * Estimativa para um item (unit = unidade do item). O preço médio só conta se for na mesma unidade
         * do item, ou se o item ainda não tem unidade (como ao adotar um preço guardado: bananas ao kg).
         */
        public Optional<Estimate> estimate(String productName, Long storeId, String unit) {
            Optional<Estimate> known = estimate(productName, storeId);
            if (known.isPresent() || typical == null) {
                return known;
            }
            return typical.find(productName)
                    .filter(p -> unit == null || sameUnit(unit, p.unit()))
                    .map(p -> new Estimate(p.price(), null, false, true));
        }

        public Optional<Estimate> estimate(String productName, Long storeId) {
            String key = TextUtils.normalize(productName);
            List<KnownPrice> first = primary.getOrDefault(key, List.of());
            List<KnownPrice> second = fallback.getOrDefault(key, List.of());
            if (storeId != null) {
                for (List<KnownPrice> source : List.of(first, second)) {
                    for (KnownPrice r : source) {
                        if (r.getStore() != null && Objects.equals(r.getStore().getId(), storeId)) {
                            return Optional.of(new Estimate(r.getUnitPrice(), storeId, false, false));
                        }
                    }
                }
            }
            List<KnownPrice> any = !first.isEmpty() ? first : second;
            if (any.isEmpty()) {
                return Optional.empty();
            }
            KnownPrice latest = any.get(0);
            Long latestStore = latest.getStore() != null ? latest.getStore().getId() : null;
            boolean other = storeId != null && !Objects.equals(storeId, latestStore);
            return Optional.of(new Estimate(latest.getUnitPrice(), latestStore, other, false));
        }
    }
}
