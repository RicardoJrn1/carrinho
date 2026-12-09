package com.carrinho.trip;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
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
import com.carrinho.list.ListItem;
import com.carrinho.list.ListService;
import com.carrinho.list.ShoppingList;
import com.carrinho.price.PriceService;
import com.carrinho.store.Store;
import com.carrinho.trip.TripDtos.MonthDto;
import com.carrinho.trip.TripDtos.StatsDto;
import com.carrinho.trip.TripDtos.StoreStatsDto;
import com.carrinho.trip.TripDtos.TripDetailDto;
import com.carrinho.trip.TripDtos.TripItemDto;
import com.carrinho.trip.TripDtos.TripSummaryDto;
import com.carrinho.trip.TripDtos.UpdateTripRequest;
import com.carrinho.user.User;

@Service
public class TripService {

    private static final ZoneId ZONE = ZoneId.of("Europe/Lisbon");
    private static final int ESTIMATE_WINDOW = 3;
    /** Meses no gráfico de gastos. */
    private static final int CHART_MONTHS = 6;

    private final TripRepository trips;
    private final PriceService priceService;
    private final ListService listService;
    private final CurrentUser currentUser;

    public TripService(TripRepository trips, PriceService priceService, ListService listService,
                       CurrentUser currentUser) {
        this.trips = trips;
        this.priceService = priceService;
        this.listService = listService;
        this.currentUser = currentUser;
    }

    /**
     * Finaliza a compra num mercado: os itens riscados desse mercado passam para o histórico,
     * os preços anotados ficam guardados para a próxima vez e os itens saem da lista.
     * amount: valor das compras corrigido (nulo = soma dos itens); donation: doação na caixa.
     */
    @Transactional
    public TripDetailDto checkout(Long listId, Long storeId, BigDecimal amount, BigDecimal donation) {
        ShoppingList list = listService.requireList(listId);
        List<ListItem> bought = listService.itemsOf(list.getId()).stream()
                .filter(ListItem::isChecked)
                .filter(i -> Objects.equals(storeId, i.getStore() != null ? i.getStore().getId() : null))
                .toList();
        if (bought.isEmpty()) {
            throw ApiException.badRequest("Não há itens riscados neste mercado");
        }

        Store store = bought.get(0).getStore();
        User user = currentUser.get();
        Trip trip = new Trip();
        trip.setFamily(list.getFamily());
        trip.setStore(store);
        trip.setUser(user);
        trip.setListGroup(list.getListGroup());

        BigDecimal itemsTotal = BigDecimal.ZERO;
        for (ListItem item : bought) {
            BigDecimal line = item.lineTotal();
            trip.addItem(new TripItem(item.getName(), item.getQuantity(), item.getUnit(), item.getUnitPrice(), line,
                    item.getPackSize(), item.getPackUnit()));
            if (line != null) {
                itemsTotal = itemsTotal.add(line);
                priceService.remember(list, user, item.getName(), store, item.getUnitPrice(), item.getUnit(),
                        item.getPackSize(), item.getPackUnit(), item.isStoreBrand());
            }
        }
        trip.setItemsTotal(itemsTotal);
        setAmounts(trip, amount != null ? amount : itemsTotal, donation);
        trips.save(trip);
        listService.deleteItems(bought);
        return toDetail(trip);
    }

    /** Corrige o valor das compras e/ou a doação de uma compra no histórico (ex.: o talão dizia outro valor). */
    @Transactional
    public TripDetailDto update(Long tripId, UpdateTripRequest request) {
        Trip trip = trips.findWithItems(tripId).orElseThrow(() -> ApiException.notFound("Compra"));
        if (!trip.getFamily().getId().equals(currentUser.familyId())) {
            throw ApiException.forbidden();
        }
        BigDecimal amount = request.amount() != null ? request.amount() : trip.getAmount();
        BigDecimal donation = request.donation() != null ? request.donation() : trip.getDonation();
        setAmounts(trip, amount, donation);
        return toDetail(trip);
    }

    /** total = valor das compras + doação (doação 0 = sem doação). */
    private static void setAmounts(Trip trip, BigDecimal amount, BigDecimal donation) {
        BigDecimal value = amount.setScale(2, RoundingMode.HALF_UP);
        BigDecimal gift = donation != null && donation.signum() > 0 ? donation.setScale(2, RoundingMode.HALF_UP) : null;
        trip.setDonation(gift);
        trip.setTotal(gift != null ? value.add(gift) : value);
    }

    /**
     * Desfaz uma compra finalizada (ex.: carregou em "Finalizar" por engano): os itens voltam
     * riscados para a lista e a compra sai do histórico. Os preços guardados mantêm-se.
     */
    @Transactional
    public void undo(Long tripId, Long listId) {
        Trip trip = trips.findWithItems(tripId).orElseThrow(() -> ApiException.notFound("Compra"));
        if (!trip.getFamily().getId().equals(currentUser.familyId())) {
            throw ApiException.forbidden();
        }
        ShoppingList list = listService.requireList(listId);
        for (TripItem i : trip.getItems()) {
            listService.restoreItem(list, trip.getStore(), i.getName(), i.getQuantity(), i.getUnit(), i.getUnitPrice(),
                    i.getPackSize(), i.getPackUnit());
        }
        trips.delete(trip);
    }

    @Transactional(readOnly = true)
    public List<TripSummaryDto> history(Long storeId) {
        return trips.findByFamilyLatestFirst(currentUser.familyId()).stream()
                .filter(t -> storeId == null || (t.getStore() != null && storeId.equals(t.getStore().getId())))
                .map(t -> new TripSummaryDto(t.getId(), storeIdOf(t), userNameOf(t), t.getTotal(), t.getDonation(),
                        t.getItemCount(), t.getPurchasedAt(), groupIdOf(t)))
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

        // Últimos meses (do mais antigo para o atual), todos presentes mesmo sem compras.
        YearMonth current = YearMonth.from(today);
        Map<YearMonth, BigDecimal> monthTotals = new LinkedHashMap<>();
        Map<YearMonth, Integer> monthTrips = new LinkedHashMap<>();
        for (int i = CHART_MONTHS - 1; i >= 0; i--) {
            monthTotals.put(current.minusMonths(i), BigDecimal.ZERO);
            monthTrips.put(current.minusMonths(i), 0);
        }

        for (Trip t : all) {
            if (!t.getPurchasedAt().isBefore(monthStart)) {
                thisMonth = thisMonth.add(t.getTotal());
                tripsThisMonth++;
            } else if (!t.getPurchasedAt().isBefore(lastMonthStart)) {
                lastMonth = lastMonth.add(t.getTotal());
            }
            YearMonth month = YearMonth.from(t.getPurchasedAt().atZone(ZONE));
            if (monthTotals.containsKey(month)) {
                monthTotals.merge(month, t.getTotal(), BigDecimal::add);
                monthTrips.merge(month, 1, Integer::sum);
            }
            byStore.computeIfAbsent(storeIdOf(t), k -> new ArrayList<>()).add(t);
        }

        List<StoreStatsDto> stores = byStore.entrySet().stream()
                .map(e -> storeStats(e.getKey(), e.getValue()))
                .toList();
        List<MonthDto> months = monthTotals.entrySet().stream()
                .map(e -> new MonthDto(e.getKey().toString(), e.getValue(), monthTrips.get(e.getKey())))
                .toList();
        return new StatsDto(thisMonth, lastMonth, tripsThisMonth, currentUser.family().getMonthlyBudget(), months,
                stores);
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
        BigDecimal itemsTotal = trip.getItemsTotal() != null ? trip.getItemsTotal() : trip.getAmount();
        return new TripDetailDto(trip.getId(), storeIdOf(trip), userNameOf(trip), trip.getTotal(), trip.getAmount(),
                itemsTotal, trip.getDonation(), trip.getPurchasedAt(), groupIdOf(trip), items);
    }

    private static Long storeIdOf(Trip trip) {
        return trip.getStore() != null ? trip.getStore().getId() : null;
    }

    private static Long groupIdOf(Trip trip) {
        return trip.getListGroup() != null ? trip.getListGroup().getId() : null;
    }

    private static String userNameOf(Trip trip) {
        return trip.getUser() != null ? trip.getUser().getName() : null;
    }
}
