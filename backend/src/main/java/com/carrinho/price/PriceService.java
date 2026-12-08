package com.carrinho.price;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.common.TextUtils;
import com.carrinho.family.Family;
import com.carrinho.store.Store;
import com.carrinho.price.PriceDtos.Estimate;
import com.carrinho.price.PriceDtos.ProductPricesDto;
import com.carrinho.price.PriceDtos.StorePriceDto;

@Service
public class PriceService {

    private final PriceRecordRepository records;

    public PriceService(PriceRecordRepository records) {
        this.records = records;
    }

    /** Dentro deste tempo, um preço novo corrige o anterior em vez de criar outro registo. */
    private static final Duration SAME_VISIT = Duration.ofHours(12);

    /**
     * Guarda o preço de um produto num mercado: passa a ser "o preço dele" nesse mercado
     * até ser alterado. Chamado quando se anota um preço num item e ao finalizar a compra.
     *  - mesmo preço que o último: só atualiza a data;
     *  - preço diferente no mesmo dia (ex.: corrigir um engano): substitui o último;
     *  - preço diferente noutro dia: cria um registo novo (fica o histórico).
     * Sem mercado não guarda — o preço é sempre de um mercado.
     */
    @Transactional
    public void remember(Family family, String productName, Store store, BigDecimal unitPrice, String unit,
                         BigDecimal packSize, String packUnit, boolean storeBrand) {
        if (store == null || unitPrice == null) {
            return;
        }
        String key = TextUtils.normalize(productName);
        if (key.isEmpty()) {
            return;
        }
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

    /** Último preço guardado de um produto num mercado. */
    @Transactional(readOnly = true)
    public Optional<PriceRecord> lastAt(Long familyId, String productName, Long storeId) {
        if (storeId == null) {
            return Optional.empty();
        }
        return records.findFirstByFamilyIdAndProductKeyAndStoreIdOrderByRecordedAtDesc(
                familyId, TextUtils.normalize(productName), storeId);
    }

    /** "un" e sem unidade são a mesma coisa. */
    public static boolean sameUnit(String a, String b) {
        return Objects.equals(a == null ? "un" : a, b == null ? "un" : b);
    }

    /**
     * Prepara estimativas para vários produtos de uma só vez (uma única consulta).
     * Prioridade: último preço no mesmo mercado; senão, último preço em qualquer mercado.
     */
    @Transactional(readOnly = true)
    public EstimateLookup lookup(Long familyId, Collection<String> productNames) {
        List<String> keys = productNames.stream().map(TextUtils::normalize).distinct().toList();
        if (keys.isEmpty()) {
            return new EstimateLookup(Map.of());
        }
        Map<String, List<PriceRecord>> byKey = new HashMap<>();
        for (PriceRecord record : records.findLatestFirst(familyId, keys)) {
            byKey.computeIfAbsent(record.getProductKey(), k -> new ArrayList<>()).add(record);
        }
        return new EstimateLookup(byKey);
    }

    /** Lista de produtos já comprados, com o último preço em cada mercado. */
    @Transactional(readOnly = true)
    public List<ProductPricesDto> comparison(Long familyId, String query) {
        String q = TextUtils.normalize(query);
        Map<String, List<PriceRecord>> byKey = new LinkedHashMap<>();
        for (PriceRecord record : records.findAllLatestFirst(familyId)) {
            if (q.isEmpty() || record.getProductKey().contains(q)) {
                byKey.computeIfAbsent(record.getProductKey(), k -> new ArrayList<>()).add(record);
            }
        }
        return byKey.values().stream().map(PriceService::toProductPrices).toList();
    }

    private static ProductPricesDto toProductPrices(List<PriceRecord> latestFirst) {
        PriceRecord newest = latestFirst.get(0);
        // Mantém só o registo mais recente por mercado.
        Map<Long, StorePriceDto> perStore = new LinkedHashMap<>();
        for (PriceRecord r : latestFirst) {
            Long storeId = r.getStore() != null ? r.getStore().getId() : null;
            BigDecimal perBase = PackSize.pricePerBase(r.getUnitPrice(), r.getUnit(), r.getPackSize(), r.getPackUnit());
            perStore.putIfAbsent(storeId, new StorePriceDto(storeId, r.getUnitPrice(), r.getUnit(), r.getPackSize(),
                    r.getPackUnit(), perBase, perBase != null ? PackSize.baseUnit(r.getUnit(), r.getPackUnit()) : null,
                    r.isStoreBrand(), r.getRecordedAt()));
        }
        List<StorePriceDto> prices = new ArrayList<>(perStore.values());
        List<StorePriceDto> withStore = prices.stream().filter(p -> p.storeId() != null).toList();
        // Se todos têm preço por kg/L (na mesma medida), compara por aí: embalagens de tamanhos diferentes.
        boolean byBase = withStore.size() > 1
                && withStore.stream().allMatch(p -> p.pricePerBase() != null)
                && withStore.stream().map(StorePriceDto::baseUnit).distinct().count() == 1;
        Comparator<StorePriceDto> order = byBase
                ? Comparator.comparing(StorePriceDto::pricePerBase)
                : Comparator.comparing(StorePriceDto::unitPrice);
        Long cheapest = prices.size() < 2 ? null : withStore.stream()
                .min(order)
                .map(StorePriceDto::storeId)
                .orElse(null);
        return new ProductPricesDto(newest.getProductKey(), newest.getProductName(), prices, cheapest,
                newest.getRecordedAt());
    }

    /** Resultado de {@link #lookup}: responde a estimativas em memória. */
    public static final class EstimateLookup {

        private final Map<String, List<PriceRecord>> byKey;

        EstimateLookup(Map<String, List<PriceRecord>> byKey) {
            this.byKey = byKey;
        }

        public Optional<Estimate> estimate(String productName, Long storeId) {
            List<PriceRecord> list = byKey.get(TextUtils.normalize(productName));
            if (list == null || list.isEmpty()) {
                return Optional.empty();
            }
            if (storeId != null) {
                for (PriceRecord r : list) {
                    if (r.getStore() != null && Objects.equals(r.getStore().getId(), storeId)) {
                        return Optional.of(new Estimate(r.getUnitPrice(), storeId, false));
                    }
                }
            }
            PriceRecord latest = list.get(0);
            Long latestStore = latest.getStore() != null ? latest.getStore().getId() : null;
            boolean other = storeId != null && !Objects.equals(storeId, latestStore);
            return Optional.of(new Estimate(latest.getUnitPrice(), latestStore, other));
        }
    }
}
