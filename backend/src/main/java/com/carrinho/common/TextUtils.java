package com.carrinho.common;

import java.text.Normalizer;
import java.util.Locale;

public final class TextUtils {

    private TextUtils() {
    }

    /**
     * Normaliza o nome de um produto para comparar históricos de preço:
     * "  Leite Meio-Gordo " e "leite meio gordo" passam a ser o mesmo produto.
     */
    public static String normalize(String value) {
        if (value == null) {
            return "";
        }
        String noAccents = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return noAccents.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", " ")
                .trim();
    }
}
