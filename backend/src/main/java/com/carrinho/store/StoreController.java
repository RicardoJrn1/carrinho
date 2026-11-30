package com.carrinho.store;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.carrinho.common.CurrentUser;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/stores")
public class StoreController {

    public record CreateStoreRequest(
            @NotBlank @Size(max = 60) String name,
            @NotBlank @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String color,
            @Size(max = 8) String emoji) {
    }

    private final StoreRepository stores;
    private final CurrentUser currentUser;

    public StoreController(StoreRepository stores, CurrentUser currentUser) {
        this.stores = stores;
        this.currentUser = currentUser;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<StoreDto> list() {
        return stores.findVisibleTo(currentUser.familyId()).stream().map(StoreDto::from).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public StoreDto create(@Valid @RequestBody CreateStoreRequest request) {
        var store = new Store(request.name().trim(), request.color(), request.emoji(), 100, currentUser.family());
        return StoreDto.from(stores.save(store));
    }
}
