package com.carrinho.savedlist;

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

import com.carrinho.savedlist.SavedListDtos.RenameRequest;
import com.carrinho.savedlist.SavedListDtos.SaveRequest;
import com.carrinho.savedlist.SavedListDtos.SavedListDto;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class SavedListController {

    private final SavedListService savedListService;

    public SavedListController(SavedListService savedListService) {
        this.savedListService = savedListService;
    }

    /** Grupos (listas base) da família, pela ordem em que foram criados. */
    @GetMapping("/saved-lists")
    public List<SavedListDto> all() {
        return savedListService.all();
    }

    /** Guarda a lista num grupo (substitui os itens dele) ou num grupo novo (até 5). */
    @PostMapping("/lists/{listId}/save")
    @ResponseStatus(HttpStatus.CREATED)
    public SavedListDto save(@PathVariable Long listId, @Valid @RequestBody(required = false) SaveRequest request) {
        return savedListService.saveFromList(listId, request);
    }

    @PatchMapping("/saved-lists/{id}")
    public SavedListDto rename(@PathVariable Long id, @Valid @RequestBody RenameRequest request) {
        return savedListService.rename(id, request.name());
    }

    @DeleteMapping("/saved-lists/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        savedListService.delete(id);
    }
}
