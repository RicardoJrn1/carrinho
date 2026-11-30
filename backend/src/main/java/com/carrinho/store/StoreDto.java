package com.carrinho.store;

public record StoreDto(Long id, String name, String color, String emoji, boolean custom) {

    public static StoreDto from(Store store) {
        return new StoreDto(store.getId(), store.getName(), store.getColor(), store.getEmoji(),
                store.getFamily() != null);
    }
}
