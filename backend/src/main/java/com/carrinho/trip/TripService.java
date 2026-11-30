package com.carrinho.trip;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.carrinho.common.ApiException;
import com.carrinho.common.CurrentUser;
import com.carrinho.common.TextUtils;
import com.carrinho.list.ListItem;
import com.carrinho.list.ListService;
import com.carrinho.list.ShoppingList;
import com.carrinho.price.PriceRecord;
import com.carrinho.price.PriceRecordRepository;
import com.carrinho.store.Store;
import com.carrinho.trip.TripDtos.StatsDto;
import com.carrinho.trip.TripDtos.StoreStatsDto;
import com.carrinho.trip.TripDtos.TripDetailDto;
import com.carrinho.trip.TripDtos.TripItemDto;
import com.carrinho.trip.TripDtos.TripSummaryDto;

@Service
public class TripService {

    private static final ZoneId ZONE = ZoneId.of("Europe/Lisbon");
    private static final int ESTIMATE_WINDOW = 3;

    private final TripRepository trips;
    private final PriceRecordRepository priceRecords;
    private final ListService listService;
    private final CurrentUser currentUser;

    public TripService(TripRepository trips, PriceRecordRepository priceRecords, ListService listService,
                       CurrentUser currentUser) {
        this.trips = trips;
        this.priceRecords = priceRecords;
        this.listService = listService;
        this.currentUser = currentUser;
    }

    /**
     * Finaliza a compra num mercado: os itens riscados desse mercado passam para o histórico,
     * os preços anotados ficam guardados para a próxima vez e os itens saem da lista.
     */
    @Transactional
    public TripDetailDto checkout(Long listId, Long storeId) {
        ShoppingList list = listService.requireList(listId);
        List<ListItem> bought = listService.itemsOf(list.getId()).stream()
                .filter(ListItem::isChecked)
                .filter(i -> Objects.equals(storeId, i.getStore() != null ? i.getStore().getId() : null))
                .toList();
        if (bought.isEmpty()) {
            throw ApiException.badRequest("Não há itens riscados neste mercado");
        }

        Store store = bought.get(0).getStore();
        Trip trip = new Trip();
        trip.setFamily(list.getFamily());
        trip.setStore(store);
        trip.setUser(currentUser.get());

        BigDecimal total = BigDecimal.ZERO;
        List<PriceRecord> newPrices = new ArrayList<>();
        for (ListItem item : bought) {
            BigDecimal line = item.lineTotal();
            trip.addItem(new TripItem(item.getName(), item.getQuantity(), item.getUnit(), item.getUnitPrice(), line));
            if (line != null) {
                total = total.add(line);
                newPrices.add(new PriceRecord(list.getFamily(), TextUtils.normalize(item.getName()), item.getName(),
                        store, item.getUnitPrice(), item.getUnit()));
            }
        }
        trip.setTotal(total);
        trips.save(trip);
        priceRecords.saveAll(newPrices);
        listService.deleteItems(bought);
        return toDetail(trip);
    }

    @Transactional(readOnly = true)
    public List<TripSummaryDto> history(Long storeId) {
        return trips.findByFamilyLatestFirst(currentUser.familyId()).stream()
                .filter(t -> storeId == null || (t.getStore() != null && storeId.equals(t.getStore().getId())))
                .map(t -> new TripSummaryDto(t.getId(), storeIdOf(t), userNameOf(t), t.getTotal(),
                        t.getItemCount(), t.getPurchasedAt()))
                .toList();
    }

    @Transactional(readOnly = true)
    public TripDetailDto detail(Long tripId) {
        Trip trip = trips.findWithItems(tripId).orElseThrow(() -> ApiException.notFound("Compra"));
        if (!trip.getFamily().getId().equals(currentUser.familyId())) {
            throw ApiException.forbidden();
        }
        return toDetail(trip);
    }

    @Transactional(readOnly = true)
    public StatsDto stats() {
        List<Trip> all = trips.findByFamilyLatestFirst(currentUser.familyId()); // mais recentes primeiro
        LocalDate today = LocalDate.now(ZONE);
        Instant monthStart = today.withDayOfMonth(1).atStartOfDay(ZONE).toInstant();
        Instant lastMonthStart = today.withDayOfMonth(1).minusMonths(1).atStartOfDay(ZONE).toInstant();

        BigDecimal thisMonth = BigDecimal.ZERO;
        BigDecimal lastMonth = BigDecimal.ZERO;
        int tripsThisMonth = 0;
        Map<Long, List<Trip>> byStore = new LinkedHashMap<>();

        for (Trip t : all) {
            if (!t.getPurchasedAt().isBefore(monthStart)) {
                thisMonth = thisMonth.add(t.getTotal());
                tripsThisMonth++;
            } else if (!t.getPurchasedAt().isBefore(lastMonthStart)) {
                lastMonth = lastMonth.add(t.getTotal());
            }
            byStore.computeIfAbsent(storeIdOf(t), k -> new ArrayList<>()).add(t);
        }

        List<StoreStatsDto> stores = byStore.entrySet().stream()
                .map(e -> storeStats(e.getKey(), e.getValue()))
                .toList();
        return new StatsDto(thisMonth, lastMonth, tripsThisMonth, stores);
    }

    private static StoreStatsDto storeStats(Long storeId, List<Trip> latestFirst) {
        BigDecimal sum = latestFirst.stream().map(Trip::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal avg = average(latestFirst);
        BigDecimal next = average(latestFirst.subList(0, Math.min(ESTIMATE_WINDOW, latestFirst.size())));
        Trip last = latestFirst.get(0);
        return new StoreStatsDto(storeId, latestFirst.size(), sum, avg, next, last.getTotal(), last.getPurchasedAt());
    }

    private static BigDecimal average(List<Trip> list) {
        BigDecimal sum = list.stream().map(Trip::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return sum.divide(BigDecimal.valueOf(list.size()), 2, RoundingMode.HALF_UP);
    }

    private static TripDetailDto toDetail(Trip trip) {
        List<TripItemDto> items = trip.getItems().stream()
                .map(i -> new TripItemDto(i.getName(), i.getQuantity(), i.getUnit(), i.getUnitPrice(), i.getLineTotal()))
                .toList();
        return new TripDetailDto(trip.getId(), storeIdOf(trip), userNameOf(trip), trip.getTotal(),
                trip.getPurchasedAt(), items);
    }

    private static Long storeIdOf(Trip trip) {
        return trip.getStore() != null ? trip.getStore().getId() : null;
    }

    private static String userNameOf(Trip trip) {
        return trip.getUser() != null ? trip.getUser().getName() : null;
    }
}
