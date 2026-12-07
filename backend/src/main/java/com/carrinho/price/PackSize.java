package com.carrinho.price;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;
import java.util.Set;

import com.carrinho.common.ApiException;

/**
 * Preço por kg ou por litro, para comparar embalagens de tamanhos diferentes
 * (ex.: 1 kg a 1,29 € vs 500 g a 0,79 € → 1,29 €/kg vs 1,58 €/kg).
 * Tem de dar os mesmos resultados que frontend/src/lib/unitPrice.js.
 */
public final class PackSize {

    public static final Set<String> UNITS = Set.of("g", "kg", "ml", "L");

    private static final BigDecimal THOUSAND = BigDecimal.valueOf(1000);

    private PackSize() {
    }

    /** Valida a unidade da embalagem (só quando há tamanho). */
    public static void validate(BigDecimal packSize, String packUnit) {
        if (packSize != null && (packUnit == null || !UNITS.contains(packUnit))) {
            throw ApiException.badRequest("Unidade da embalagem inválida (use g, kg, ml ou L)");
        }
    }

    public static boolean same(BigDecimal sizeA, String unitA, BigDecimal sizeB, String unitB) {
        if (sizeA == null || sizeB == null) {
            return sizeA == null && sizeB == null;
        }
        return sizeA.compareTo(sizeB) == 0 && Objects.equals(unitA, unitB);
    }

    /**
     * Preço por kg (ou por L) de um item/preço guardado, ou null se não der para saber.
     *  - vendido ao kg / L: o próprio preço; ao g: × 1000;
     *  - à unidade / embalagem com tamanho: preço ÷ tamanho em kg (ou L).
     */
    public static BigDecimal pricePerBase(BigDecimal unitPrice, String unit, BigDecimal packSize, String packUnit) {
        if (unitPrice == null) {
            return null;
        }
        if ("kg".equals(unit) || "L".equals(unit)) {
            return unitPrice;
        }
        if ("g".equals(unit)) {
            return unitPrice.multiply(THOUSAND);
        }
        if (packSize == null || packSize.signum() <= 0 || packUnit == null) {
            return null;
        }
        BigDecimal base = switch (packUnit) {
            case "g", "ml" -> packSize.divide(THOUSAND, 6, RoundingMode.HALF_UP);
            case "kg", "L" -> packSize;
            default -> null;
        };
        return base == null || base.signum() <= 0 ? null : unitPrice.divide(base, 4, RoundingMode.HALF_UP);
    }

    /** "kg" para pesos, "L" para volumes (null se não houver). */
    public static String baseUnit(String unit, String packUnit) {
        if ("kg".equals(unit) || "g".equals(unit)) {
            return "kg";
        }
        if ("L".equals(unit)) {
            return "L";
        }
        if (packUnit == null) {
            return null;
        }
        return packUnit.equals("g") || packUnit.equals("kg") ? "kg" : "L";
    }
}
