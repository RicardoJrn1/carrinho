package com.carrinho.price;

import com.carrinho.list.ShoppingList;

/**
 * De onde vêm (e para onde vão) os preços de uma lista:
 *  - ESTIMATED: preços estimados, iguais para toda a gente e mantidos por quem gere os preços
 *    (ver {@link PriceAdmins}). Os preços que os outros anotam ficam só no item.
 *  - OWN: os preços da casa. Os que se anotam ficam guardados para a casa; quando a casa ainda
 *    não tem o preço de um produto, usa o estimado.
 */
public enum PriceMode {
    ESTIMATED,
    OWN;

    /** Listas antigas (sem modo) usam os preços estimados. */
    public static PriceMode of(ShoppingList list) {
        return list != null && "OWN".equals(list.getPriceMode()) ? OWN : ESTIMATED;
    }
}
