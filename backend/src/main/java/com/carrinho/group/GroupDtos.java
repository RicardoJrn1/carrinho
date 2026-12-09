package com.carrinho.group;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class GroupDtos {

    private GroupDtos() {
    }

    /** Criar ou mudar o nome de um grupo. */
    public record GroupRequest(@NotBlank @Size(max = 40) String name) {
    }

    /** listCount: quantas listas tem (só se pode apagar um grupo vazio). */
    public record GroupDto(Long id, String name, long listCount) {
    }
}
