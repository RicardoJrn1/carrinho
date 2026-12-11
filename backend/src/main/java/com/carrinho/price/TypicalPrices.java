package com.carrinho.price;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import com.carrinho.common.TextUtils;

/**
 * Preços médios dos produtos do catálogo nos supermercados em Portugal (pesquisa feita à mão), em
 * {@code resources/typical-prices.csv}. São o último recurso das estimativas: só contam quando o produto
 * não tem nenhum preço guardado (nem estimado pelo administrador, nem da casa).
 * Assim que o administrador anota um preço, passa a valer esse.
 *
 * Colunas: nome;preco;unidade;embalagem;unidade_embalagem;min;max;fonte
 *  - unidade "kg": preço ao quilo (fruta, legumes, carne e peixe ao peso); "un": preço de uma embalagem típica.
 * Para atualizar: edite o CSV (o nome tem de ser o do catálogo, frontend/src/lib/catalog.js).
 */
@Component
public class TypicalPrices {

    private static final Logger log = LoggerFactory.getLogger(TypicalPrices.class);
    private static final String FILE = "typical-prices.csv";

    /** Um preço médio: unit "kg" ou "un"; pack = embalagem típica (pode faltar). */
    public record TypicalPrice(String name, BigDecimal price, String unit, BigDecimal packSize, String packUnit) {
    }

    private final Map<String, TypicalPrice> byKey;

    public TypicalPrices() {
        this(load());
    }

    TypicalPrices(Map<String, TypicalPrice> byKey) {
        this.byKey = Collections.unmodifiableMap(byKey);
    }

    /** Preço médio de um produto (pelo nome, sem ligar a maiúsculas/acentos). */
    public Optional<TypicalPrice> find(String productName) {
        return Optional.ofNullable(byKey.get(TextUtils.normalize(productName)));
    }

    public int size() {
        return byKey.size();
    }

    private static Map<String, TypicalPrice> load() {
        Map<String, TypicalPrice> map = new LinkedHashMap<>();
        ClassPathResource resource = new ClassPathResource(FILE);
        if (!resource.exists()) {
            log.warn("Sem {}: as listas não terão preços médios", FILE);
            return map;
        }
        try (InputStream in = resource.getInputStream();
             BufferedReader reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line;
            boolean header = true;
            while ((line = reader.readLine()) != null) {
                if (header) {
                    header = false;
                    continue;
                }
                parse(line).ifPresent(p -> map.put(TextUtils.normalize(p.name()), p));
            }
        } catch (IOException e) {
            log.warn("Não foi possível ler {}: {}", FILE, e.getMessage());
        }
        log.info("Preços médios: {} produtos", map.size());
        return map;
    }

    static Optional<TypicalPrice> parse(String line) {
        String[] cols = line.split(";", -1);
        if (cols.length < 5 || cols[0].isBlank()) {
            return Optional.empty();
        }
        BigDecimal price = decimal(cols[1]);
        if (price == null || price.signum() <= 0) {
            return Optional.empty();
        }
        String unit = "kg".equalsIgnoreCase(cols[2].trim()) ? "kg" : "un";
        BigDecimal packSize = "un".equals(unit) ? decimal(cols[3]) : null;
        String packUnit = cols[4].trim();
        if (packSize == null || packSize.signum() <= 0 || !PackSize.UNITS.contains(packUnit)) {
            packSize = null;
            packUnit = null;
        }
        return Optional.of(new TypicalPrice(cols[0].trim(), price, unit, packSize, packUnit));
    }

    private static BigDecimal decimal(String value) {
        try {
            String v = value.trim().replace(',', '.');
            return v.isEmpty() ? null : new BigDecimal(v);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
