package com.carrinho.trip;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.carrinho.trip.TripDtos.CheckoutRequest;
import com.carrinho.trip.TripDtos.StatsDto;
import com.carrinho.trip.TripDtos.TripDetailDto;
import com.carrinho.trip.TripDtos.TripSummaryDto;
import com.carrinho.trip.TripDtos.UndoCheckoutRequest;
import com.carrinho.trip.TripDtos.UpdateTripRequest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class TripController {

    private final TripService tripService;

    public TripController(TripService tripService) {
        this.tripService = tripService;
    }

    @PostMapping("/lists/{listId}/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public TripDetailDto checkout(@PathVariable Long listId, @Valid @RequestBody CheckoutRequest request) {
        return tripService.checkout(listId, request.storeId(), request.amount(), request.donation());
    }

    @GetMapping("/trips")
    public List<TripSummaryDto> history(@RequestParam(required = false) Long storeId) {
        return tripService.history(storeId);
    }

    @GetMapping("/trips/{tripId}")
    public TripDetailDto detail(@PathVariable Long tripId) {
        return tripService.detail(tripId);
    }

    /** Corrige o valor das compras e/ou a doação (ex.: o talão dizia outro valor). */
    @PatchMapping("/trips/{tripId}")
    public TripDetailDto update(@PathVariable Long tripId, @Valid @RequestBody UpdateTripRequest request) {
        return tripService.update(tripId, request);
    }

    /** Desfaz uma compra finalizada: os itens voltam (riscados) para a lista indicada. */
    @PostMapping("/trips/{tripId}/undo")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void undo(@PathVariable Long tripId, @Valid @RequestBody UndoCheckoutRequest request) {
        tripService.undo(tripId, request.listId());
    }

    @GetMapping("/stats")
    public StatsDto stats() {
        return tripService.stats();
    }
}
