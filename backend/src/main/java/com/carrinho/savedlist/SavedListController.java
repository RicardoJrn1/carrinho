package com.carrinho.savedlist;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.carrinho.savedlist.SavedListDtos.SavedListDto;

@RestController
@RequestMapping("/api")
public class SavedListController {

    private final SavedListService savedListService;

    public SavedListController(SavedListService savedListService) {
        this.savedListService = savedListService;
    }

    /** Listas base guardadas pela família (uma por mercado, mais a "sem preferência"). */
    @GetMapping("/saved-lists")
    public List<SavedListDto> all() {
        return savedListService.all();
    }

    /** Guarda a lista como base do seu mercado (substitui a anterior). */
    @PostMapping("/lists/{listId}/save")
    @ResponseStatus(HttpStatus.CREATED)
    public SavedListDto save(@PathVariable Long listId) {
        return savedListService.saveFromList(listId);
    }
}
