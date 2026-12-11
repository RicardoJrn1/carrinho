"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Carrot, CircleAlert, LayoutGrid, MoreHorizontal, ShoppingCart } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSWRConfig } from "swr";
import AddItemBar from "@/components/items/AddItemBar";
import CartBar from "@/components/items/CartBar";
import CatalogSheet, { namesInList } from "@/components/items/CatalogSheet";
import CheckoutDone from "@/components/items/CheckoutDone";
import CheckoutSheet from "@/components/items/CheckoutSheet";
import DuplicateSheet from "@/components/items/DuplicateSheet";
import ItemSheet from "@/components/items/ItemSheet";
import StoreGroup from "@/components/items/StoreGroup";
import StoreTabs, { ALL_TAB } from "@/components/items/StoreTabs";
import PageHeader from "@/components/layout/PageHeader";
import ListFormSheet from "@/components/lists/ListFormSheet";
import ListMenuSheet from "@/components/lists/ListMenuSheet";
import StoreBadge from "@/components/stores/StoreBadge";
import StorePicker from "@/components/stores/StorePicker";
import BottomSheet from "@/components/ui/BottomSheet";
import EmptyState from "@/components/ui/EmptyState";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { PageLoader } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import {
  priceSourceOf,
  SAVED_LISTS_KEY,
  useGroups,
  useList,
  useLists,
  useOpenItems,
  usePriceSettings,
  useStats,
  useStores,
} from "@/hooks/useApi";
import { useListActions } from "@/hooks/useListActions";
import { usePreference } from "@/hooks/usePreference";
import { api } from "@/lib/api";
import { formatEuro, plural } from "@/lib/format";
import { t } from "@/lib/i18n";
import { sameGroup, setActiveGroupId } from "@/lib/groups";
import { findStore, storeKey } from "@/lib/stores";
import { listToText, shareText } from "@/lib/shareList";
import { normalizeName } from "@/lib/text";
import { computeTotals } from "@/lib/totals";

export default function ListPage() {
  const { id } = useParams();
  const router = useRouter();
  const toast = useToast();

  const { data: list, error, mutate } = useList(id);
  const { data: stores = [] } = useStores();
  const { data: stats } = useStats();
  const { data: allOpenItems } = useOpenItems();
  const { data: lists } = useLists();
  const { data: listGroups = [] } = useGroups();
  const { data: priceSettings } = usePriceSettings();
  const { mutate: globalMutate } = useSWRConfig();

  // Cada grupo é separado: aqui só contam os itens das listas do mesmo grupo desta lista.
  const listGroupId = list?.groupId ?? null;
  const openItems = useMemo(
    () => allOpenItems?.filter((i) => sameGroup(i.groupId, listGroupId)),
    [allOpenItems, listGroupId],
  );
  const listGroup = listGroups.find((g) => g.id === listGroupId) ?? null;
  // Ao voltar à página inicial, abre o grupo desta lista.
  useEffect(() => {
    if (listGroupId != null) setActiveGroupId(listGroupId);
  }, [listGroupId]);

  /**
   * Numa lista "sem preferência", um item riscado com mercado (comprado lá) passa para a lista desse
   * mercado no mesmo grupo, se houver (a mais recente) — o servidor faz o mesmo. Assim não ficam
   * dois carrinhos do mesmo mercado.
   */
  const moveTargetFor = useCallback(
    (item) => {
      if (!list || list.storeId != null || !item.checked || item.storeId == null) return null;
      const target = lists?.find(
        (l) => l.storeId === item.storeId && l.id !== list.id && sameGroup(l.groupId, list.groupId),
      );
      return target ? { id: target.id, name: target.name } : null;
    },
    [list, lists],
  );
  const onMoved = useCallback(
    (item, target) =>
      toast(t("'{name}' passou para a lista '{list}'", { name: item.name, list: target.name }), "success", {
        action: { label: "Abrir", onClick: () => router.push(`/app/lista/${target.id}`) },
      }),
    [toast, router],
  );
  const actions = useListActions(id, mutate, { moveTargetFor, onMoved });

  const [tab, setTab] = useState(ALL_TAB);
  const [addStoreId, setAddStoreId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [checkoutKey, setCheckoutKey] = useState(null);
  const [pickingStore, setPickingStore] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [duplicate, setDuplicate] = useState(null); // aviso de item repetido: { ..., resolve }
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [done, setDone] = useState(null); // animação "Compra guardada": { store, total }
  const hideDone = useCallback(() => setDone(null), []);
  // Arrumar os itens por secção da loja (frutas, padaria, talho…) — preferência deste dispositivo.
  const [bySection, setBySection] = usePreference("carrinho.porSeccao", true);
  // Ao adicionar um item, abre logo os detalhes (para ver o preço e a quantidade). Riscar só risca.
  const [openOnAdd, setOpenOnAdd] = usePreference("carrinho.detalhesAoAdicionar", true);
  const itemNames = useMemo(() => namesInList(list?.items), [list?.items]);

  // Vindo da pesquisa da página inicial (/app/lista/5?item=9): mostra logo esse item — desliza até ele e destaca-o.
  const wantedItem = useRef(undefined);
  const [highlightId, setHighlightId] = useState(null);
  useEffect(() => {
    if (wantedItem.current === undefined) {
      wantedItem.current = new URLSearchParams(window.location.search).get("item");
      // Tira o ?item= do endereço (recarregar a página não volta a saltar para o item).
      if (wantedItem.current) window.history.replaceState(null, "", window.location.pathname);
    }
    if (!wantedItem.current || !list) return;
    const found = list.items.find((i) => String(i.id) === wantedItem.current);
    if (!found) return; // a lista guardada no telemóvel pode ainda não o ter: espera pela atualização
    wantedItem.current = null;
    setTab(ALL_TAB);
    setHighlightId(found.id);
  }, [list]);
  useEffect(() => {
    if (highlightId == null) return;
    const scroll = setTimeout(
      () => document.querySelector(`[data-item-id="${highlightId}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }),
      150,
    );
    const clear = setTimeout(() => setHighlightId(null), 3000);
    return () => {
      clearTimeout(scroll);
      clearTimeout(clear);
    };
  }, [highlightId]);

  // Objeto estável para o formulário de renomear não ser reposto a cada atualização automática.
  const listInfo = useMemo(
    () =>
      list ? { name: list.name, storeId: list.storeId ?? null, priceMode: list.priceMode, groupId: list.groupId ?? null } : null,
    [list?.name, list?.storeId, list?.priceMode, list?.groupId], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Lista "de um mercado": todos os itens são desse mercado (sem separadores nem troca de mercado).
  // Lista "sem preferência" (🛒): cada item pode ir para um mercado diferente.
  const isStoreList = list?.storeId != null;

  const storeOf = useCallback((storeId) => findStore(stores, storeId), [stores]);

  // Agrupa os itens por mercado, pela ordem dos mercados (e "Sem preferência" no fim).
  const groups = useMemo(() => {
    if (!list) return [];
    const byKey = new Map();
    for (const item of list.items) {
      const key = storeKey(item.storeId);
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key).push(item);
    }
    const order = [...stores.map((s) => storeKey(s.id)), "none"];
    return [...byKey.entries()]
      .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
      .map(([key, items]) => {
        const store = storeOf(items[0].storeId);
        return { key, store, items, total: items.length, checked: items.filter((i) => i.checked).length };
      });
  }, [list, stores, storeOf]);

  // Numa lista de um mercado há um único grupo, sempre ativo.
  // Noutras, o grupo ativo é o separador escolhido; se ficou vazio (ex.: após finalizar), volta a "Todos".
  const activeGroup = isStoreList
    ? (groups.find((g) => g.key === storeKey(list.storeId)) ?? groups[0])
    : groups.find((g) => g.key === tab);
  useEffect(() => {
    if (list && tab !== ALL_TAB && !activeGroup) setTab(ALL_TAB);
  }, [list, tab, activeGroup]);

  const changeTab = (key) => {
    setTab(key);
    const group = groups.find((g) => g.key === key);
    if (group) setAddStoreId(group.store.id);
  };

  // Mercado da vista atual: o da lista, ou o separador escolhido numa lista "sem preferência".
  const viewStoreId = isStoreList ? list.storeId : activeGroup?.store?.id ?? null;
  // Itens "sem preferência" (sem mercado, desta e das outras listas): aparecem destacados na vista
  // de qualquer mercado, para não se esquecerem — podem ser comprados aqui.
  const noPreference = useMemo(() => {
    if (!list || viewStoreId == null) return [];
    const own = list.items
      .filter((i) => i.storeId == null && !i.checked)
      .map((i) => ({ ...i, listId: list.id, listName: list.name }));
    const others = (openItems || []).filter(
      (i) => i.storeId == null && !i.checked && String(i.listId) !== String(list.id),
    );
    return [...own, ...others];
  }, [list, viewStoreId, openItems]);

  const scopeItems = activeGroup ? activeGroup.items : list?.items || [];
  const totals = computeTotals(scopeItems);
  const usualSpend = activeGroup
    ? stats?.stores?.find((s) => s.storeId === activeGroup.store.id)?.nextTripEstimate
    : undefined;

  /**
   * Adiciona e (se a preferência estiver ligada) abre os detalhes do item, para ver o preço e a quantidade.
   * Espera um pouco pela resposta do servidor, que traz o preço guardado do mercado; sem rede, abre logo.
   */
  const addItem = (draft, details) => {
    const { temp, created } = actions.add(draft);
    if (!details || !openOnAdd) return;
    Promise.race([created, new Promise((resolve) => setTimeout(() => resolve(temp), 1500))]).then((item) => {
      if (item) setEditing({ ...item, isNew: true });
    });
  };

  /**
   * Antes de adicionar: se o mesmo produto já está numa lista da família (nesta ou noutra),
   * mostra um aviso. Devolve true se adicionou e false se a pessoa cancelou.
   * details = false: não abre os detalhes (ex.: a escolher vários do catálogo).
   */
  const handleAdd = (draft, { details = true } = {}) => {
    const key = normalizeName(draft.name);
    const here = list.items
      .filter((i) => normalizeName(i.name) === key)
      .map((i) => ({ ...i, listId: list.id, listName: list.name }));
    const elsewhere = (openItems || []).filter((i) => i.key === key && i.listId !== list.id);
    const matches = [...here, ...elsewhere];

    if (matches.length === 0) {
      addItem(draft, details);
      return true;
    }
    return new Promise((resolve) => {
      setDuplicate({ name: draft.name, targetStoreId: draft.storeId ?? null, listId: list.id, matches, draft, details, resolve });
    });
  };

  /**
   * Fecha o aviso de item repetido.
   *  "add"    → adiciona aqui e mantém nos outros mercados
   *  "move"   → tira dos outros mercados e adiciona aqui (com a quantidade que lá tinha)
   *  "cancel" → não adiciona (o texto fica no campo)
   */
  const closeDuplicate = async (action) => {
    if (!duplicate) return;
    const { draft, matches, targetStoreId, details, resolve } = duplicate;
    setDuplicate(null);
    if (action === "cancel") return resolve(false);

    if (action === "move") {
      const moving = matches.filter((m) => (m.storeId ?? null) !== (targetStoreId ?? null));
      const keepQuantity = moving.length === 1 && Number(draft.quantity) === 1;
      // Ao mover um só item, mantém o nome e a quantidade que tinha no outro mercado.
      addItem(
        keepQuantity
          ? { ...draft, name: moving[0].name, quantity: Number(moving[0].quantity), unit: moving[0].unit }
          : draft,
        details,
      );
      try {
        await Promise.all(
          moving.map((m) => (m.listId === list.id ? actions.remove(m) : api(`/api/items/${m.id}`, { method: "DELETE" }))),
        );
        globalMutate((key) => typeof key === "string" && /^\/api\/(lists|items)/.test(key));
        const from = [...new Set(moving.map((m) => storeOf(m.storeId).name))].join(" e ");
        const to = targetStoreId != null ? `o ${storeOf(targetStoreId).name}` : "esta lista";
        toast(`'${draft.name}' passou do ${from} para ${to}`);
      } catch (e) {
        toast(e.message, "error");
      }
      return resolve(true);
    }

    addItem(draft, details);
    resolve(true);
  };

  // Mercado onde os novos itens entram (o da lista, ou o escolhido no logótipo da barra).
  const targetStoreId = isStoreList ? list.storeId : addStoreId;

  /** Pôr no carrinho / tirar (arrastar para a esquerda; ou o círculo de um item já no carrinho). */
  const toggleItem = (item) => actions.toggle(item);

  /** Círculo do item: prioritário (⭐), essencial nesta compra. */
  const togglePriority = (item) => actions.togglePriority(item);
  /** Prioridade de um item "sem preferência": desta lista ou de outra. */
  const togglePriorityNoPreference = (item) =>
    String(item.listId) === String(list.id) ? actions.togglePriority(item) : actions.togglePriorityElsewhere(item);

  /** Item "sem preferência" comprado neste mercado: entra nesta compra. */
  const takeHere = (item) => actions.takeHere(item, viewStoreId);

  /** Tocar num item "sem preferência": se é desta lista abre os detalhes; senão abre a lista dele. */
  const openNoPreference = (item) => {
    if (String(item.listId) === String(list.id)) setEditing(item);
    else router.push(`/app/lista/${item.listId}`);
  };

  /** Apagar (arrastando o item para a direita, ou nos detalhes), com "Desfazer" no aviso. */
  const deleteItem = (item) => {
    actions.remove(item);
    toast(t("'{name}' apagado", { name: item.name }), "success", { action: { label: "Desfazer", onClick: () => actions.restore(item) } });
  };

  /** Apagar um item "sem preferência" mostrado nesta lista: se é de outra lista, apaga-o lá. */
  const deleteNoPreference = (item) => {
    if (String(item.listId) === String(list.id)) {
      deleteItem(item);
      return;
    }
    actions.removeElsewhere(item);
    toast(t("'{name}' apagado da lista '{list}'", { name: item.name, list: item.listName }), "success", {
      action: { label: "Desfazer", onClick: () => actions.restoreElsewhere(item) },
    });
  };

  const checkoutGroup = groups.find((g) => g.key === checkoutKey);
  const checkoutItems = checkoutGroup?.items.filter((i) => i.checked) || [];

  const confirmCheckout = async (storeId, extra) => {
    const trip = await actions.checkout(storeId, extra);
    if (trip) {
      setCheckoutKey(null);
      setDone({ store: storeOf(storeId), total: trip.total });
      toast(t("Compra guardada · {store} · {total}", { store: storeOf(storeId).name, total: formatEuro(trip.total) }), "success", {
        action: {
          label: "Desfazer",
          onClick: async () => {
            if (await actions.undoCheckout(trip.id)) toast("Compra desfeita: os itens voltaram à lista");
          },
        },
      });
    }
  };

  /** Partilhar a lista como texto (menu de partilha do telemóvel, ou WhatsApp). */
  const shareList = async () => {
    setMenuOpen(false);
    await shareText(list.name, listToText(list, stores, { bySection }));
  };

  const copyList = async () => {
    try {
      await navigator.clipboard.writeText(listToText(list, stores, { bySection }));
      toast("Lista copiada — cole onde quiser");
    } catch {
      toast("Não foi possível copiar", "error");
    }
    setMenuOpen(false);
  };

  const renameList = async ({ name, storeId, priceMode, groupId }) => {
    try {
      const body = storeId != null ? { name, storeId, priceMode } : { name, clearStore: true, emoji: "🛒", priceMode };
      const movesGroup = groupId != null && groupId !== list.groupId;
      if (movesGroup) body.groupId = groupId;
      await api(`/api/lists/${id}`, { method: "PATCH", body });
      mutate();
      if (movesGroup) {
        globalMutate((key) => typeof key === "string" && /^\/api\/(lists|items\/open|groups)/.test(key));
        toast(t("A lista passou para o grupo '{name}'", { name: listGroups.find((g) => g.id === groupId)?.name ?? "" }));
      }
      return true;
    } catch (e) {
      toast(e.message, "error");
      return false;
    }
  };

  /** Guarda esta lista como lista base do grupo e do mercado dela (substitui a anterior). */
  const saveBaseList = async () => {
    setMenuOpen(false);
    try {
      const saved = await api(`/api/lists/${id}/save`, { method: "POST" });
      globalMutate(SAVED_LISTS_KEY);
      const where = list.storeId != null ? `do ${storeOf(list.storeId).name}` : "sem preferência";
      const count = plural(saved.itemCount, "item", "itens");
      toast(
        listGroup && listGroups.length > 1
          ? t("Lista base {where} em '{group}' guardada · {count}", { where, group: listGroup.name, count })
          : t("Lista base {where} guardada · {count}", { where, count }),
      );
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const deleteList = async () => {
    try {
      await api(`/api/lists/${id}`, { method: "DELETE" });
      router.replace("/app");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  // Sem rede mas com a lista guardada no dispositivo: mostra-a na mesma.
  if (error && !list) {
    return (
      <EmptyState emoji="🙈" icon={CircleAlert} title="Não foi possível abrir a lista" text={error.message}>
        <button onClick={() => router.push("/app")} className="font-strong text-link underline">
          Voltar às listas
        </button>
      </EmptyState>
    );
  }
  if (!list) return <PageLoader />;

  return (
    <>
      <PageHeader
        backHref="/app"
        subtitle={
          list.storeId != null ? (
            <span className="inline-flex items-center gap-1.5">
              <StoreBadge store={storeOf(list.storeId)} size={18} />
              {storeOf(list.storeId).name} · {plural(list.items.length, "item", "itens")}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <ThemedIcon emoji="🛒" icon={ShoppingCart} iconClassName="h-4 w-4" />
              {plural(list.items.length, "item", "itens")}
            </span>
          )
        }
        title={list.name}
        action={
          <button
            onClick={() => setMenuOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-control bg-surface shadow-soft ring-1 ring-line"
            aria-label="Opções da lista"
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>
        }
      />

      <div className="sticky top-0 z-20 -mx-4 space-y-3 bg-canvas/85 px-4 pt-2 pb-3 backdrop-blur-md">
        {!isStoreList && groups.length > 0 && (
          <StoreTabs tabs={groups} active={tab} onChange={changeTab} totalCount={list.items.length} />
        )}
        <AddItemBar
          storeId={targetStoreId}
          stores={stores}
          priceSource={priceSourceOf(list)}
          onAdd={handleAdd}
          onPickStore={isStoreList ? undefined : () => setPickingStore(true)}
          onOpenCatalog={() => setCatalogOpen(true)}
        />
      </div>

      {list.items.length === 0 && noPreference.length === 0 ? (
        <EmptyState
          emoji="🥕"
          icon={Carrot}
          title="Lista vazia"
          text={
            isStoreList
              ? t("Escreva acima o que precisa no {store}, ou escolha dos essenciais.", { store: storeOf(list.storeId).name })
              : t("Escreva acima o que precisa, ou escolha dos essenciais. Toque no círculo para escolher o mercado de cada item.")
          }
        >
          <button
            type="button"
            onClick={() => setCatalogOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-control border border-line bg-surface px-4 font-strong shadow-soft"
          >
            <LayoutGrid className="h-4 w-4" />
            Escolher dos essenciais
          </button>
        </EmptyState>
      ) : (
        <motion.div layout className="mt-2 space-y-5">
          <AnimatePresence mode="popLayout">
            {(activeGroup
              ? [activeGroup]
              : isStoreList
                ? [{ key: storeKey(list.storeId), store: storeOf(list.storeId), items: [] }] // lista vazia, só com "sem preferência"
                : groups
            ).map((g) => (
              <StoreGroup
                key={g.key}
                store={g.store}
                items={g.items}
                showHeader={!activeGroup && !isStoreList}
                bySection={bySection}
                onToggle={toggleItem}
                onPriority={togglePriority}
                onOpen={setEditing}
                onDelete={deleteItem}
                onCheckout={() => setCheckoutKey(g.key)}
                noPreference={viewStoreId != null ? noPreference : []}
                currentListId={list.id}
                onTakeHere={takeHere}
                onOpenNoPreference={openNoPreference}
                onDeleteNoPreference={deleteNoPreference}
                onPriorityNoPreference={togglePriorityNoPreference}
                highlightId={highlightId}
              />
            ))}
          </AnimatePresence>
          <p className="text-center text-xs text-fg-3">{t("Deslize para a direita para apagar e para a esquerda para pôr no carrinho. O círculo marca como prioritário.")}</p>
        </motion.div>
      )}

      {list.items.length > 0 && (
        <CartBar
          totals={totals}
          usualSpend={usualSpend}
          onCheckout={activeGroup ? () => setCheckoutKey(activeGroup.key) : undefined}
        />
      )}

      <ItemSheet
        item={editing}
        stores={stores}
        lockedStore={isStoreList ? storeOf(list.storeId) : null}
        priceSource={priceSourceOf(list)}
        priceNote={
          list.priceMode === "OWN"
            ? null
            : priceSettings?.manager
              ? t("Preço estimado: ao mudá-lo, atualiza o preço de todos.")
              : t("Preço estimado: se o mudar, fica só nesta lista.")
        }
        onClose={() => setEditing(null)}
        onSave={actions.update}
        onDelete={deleteItem}
      />

      {/* Antes do aviso de repetido, para esse aviso aparecer por cima do catálogo. */}
      <CatalogSheet
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        store={targetStoreId != null ? storeOf(targetStoreId) : null}
        inList={itemNames}
        onAdd={(name) => handleAdd({ name, quantity: 1, storeId: targetStoreId }, { details: false })}
      />

      <DuplicateSheet
        duplicate={duplicate}
        stores={stores}
        priceSource={priceSourceOf(list)}
        onConfirm={() => closeDuplicate("add")}
        onMove={() => closeDuplicate("move")}
        onCancel={() => closeDuplicate("cancel")}
      />

      <CheckoutSheet
        store={checkoutGroup && checkoutItems.length ? checkoutGroup.store : null}
        items={checkoutItems}
        onClose={() => setCheckoutKey(null)}
        onConfirm={confirmCheckout}
        monthlyBudget={stats?.monthlyBudget}
        spentThisMonth={stats?.spentThisMonth}
      />

      <CheckoutDone done={done} onDone={hideDone} />

      <BottomSheet open={pickingStore} onClose={() => setPickingStore(false)} title="Adicionar itens em…">
        <StorePicker
          stores={stores}
          value={addStoreId}
          onChange={(storeId) => {
            setAddStoreId(storeId);
            setPickingStore(false);
          }}
        />
      </BottomSheet>

      <ListMenuSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onShare={shareList}
        onCopy={copyList}
        bySection={bySection}
        onToggleSection={() => setBySection(!bySection)}
        openOnAdd={openOnAdd}
        onToggleOpenOnAdd={() => setOpenOnAdd(!openOnAdd)}
        onRename={() => {
          setMenuOpen(false);
          setRenaming(true);
        }}
        onSaveTemplate={saveBaseList}
        onDelete={deleteList}
      />

      <ListFormSheet
        open={renaming}
        onClose={() => setRenaming(false)}
        initial={listInfo}
        title="Editar lista"
        submitLabel={t("Guardar")}
        onSubmit={renameList}
      />

    </>
  );
}
