package com.carrinho.list;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.carrinho.list.ListDtos.CreateItemRequest;
import com.carrinho.list.ListDtos.CreateListRequest;
import com.carrinho.list.ListDtos.ItemDto;
import com.carrinho.list.ListDtos.ListDetailDto;
import com.carrinho.list.ListDtos.ListSummaryDto;
import com.carrinho.list.ListDtos.OpenItemDto;
import com.carrinho.list.ListDtos.UpdateItemRequest;
import com.carrinho.list.ListDtos.UpdateListRequest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class ListController {

    private final ListService listService;

    public ListController(ListService listService) {
        this.listService = listService;
    }

    @GetMapping("/lists")
    public List<ListSummaryDto> summaries() {
        return listService.summaries();
    }

    @PostMapping("/lists")
    @ResponseStatus(HttpStatus.CREATED)
    public ListSummaryDto create(@Valid @RequestBody CreateListRequest request) {
        return listService.create(request);
    }

    /** Itens em todas as listas da família (resumo). */
    @GetMapping("/items/open")
    public List<OpenItemDto> openItems() {
        return listService.openItems();
    }

    @GetMapping("/lists/{listId}")
    public ListDetailDto detail(@PathVariable Long listId) {
        return listService.detail(listId);
    }

    @PatchMapping("/lists/{listId}")
    public ListDetailDto update(@PathVariable Long listId, @Valid @RequestBody UpdateListRequest request) {
        return listService.update(listId, request);
    }

    @DeleteMapping("/lists/{listId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long listId) {
        listService.delete(listId);
    }

    @PostMapping("/lists/{listId}/items")
    @ResponseStatus(HttpStatus.CREATED)
    public ItemDto addItem(@PathVariable Long listId, @Valid @RequestBody CreateItemRequest request) {
        return listService.addItem(listId, request);
    }

    @PatchMapping("/items/{itemId}")
    public ItemDto updateItem(@PathVariable Long itemId, @Valid @RequestBody UpdateItemRequest request) {
        return listService.updateItem(itemId, request);
    }

    @DeleteMapping("/items/{itemId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteItem(@PathVariable Long itemId) {
        listService.deleteItem(itemId);
    }
}
