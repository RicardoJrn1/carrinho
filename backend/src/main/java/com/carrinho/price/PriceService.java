package com.carrinho.price;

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
import com.carrinho.price.PriceDtos.Estimate;
import com.carrinho.price.PriceDtos.ProductPricesDto;
import com.carrinho.price.PriceDtos.StorePriceDto;

@Service
public class PriceService {

    private final PriceRecordRepository records;

    public PriceService(PriceRecordRepository records) {
        this.records = records;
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
            perStore.putIfAbsent(storeId,
                    new StorePriceDto(storeId, r.getUnitPrice(), r.getUnit(), r.getRecordedAt()));
        }
        List<StorePriceDto> prices = new ArrayList<>(perStore.values());
        Long cheapest = prices.size() < 2 ? null : prices.stream()
                .filter(p -> p.storeId() != null)
                .min(Comparator.comparing(StorePriceDto::unitPrice))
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
