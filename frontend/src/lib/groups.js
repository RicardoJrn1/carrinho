/**
 * Grupos de listas (ex.: «Casa», «Viagem»): cada lista está num grupo, e cada grupo é separado
 * (itens "sem preferência", aviso de item repetido e total do carrinho só juntam as listas do mesmo grupo).
 * O grupo aberto fica guardado neste dispositivo.
 */

/** Igual ao limite do servidor (GroupService.MAX_GROUPS). */
export const MAX_GROUPS = 5;

const KEY = "carrinho.grupo";
const listeners = new Set();

/**
 * O item (ou lista) é do mesmo grupo? Sem grupo conhecido (dados de antes dos grupos, ou ainda a carregar)
 * conta como sendo de todos, para nada desaparecer.
 */
export const sameGroup = (a, b) => a == null || b == null || Number(a) === Number(b);

export function getActiveGroupId() {
  try {
    const value = localStorage.getItem(KEY);
    return value ? Number(value) : null;
  } catch {
    return null;
  }
}

export function setActiveGroupId(id) {
  try {
    if (id == null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(id));
  } catch {
    /* sem armazenamento: vale só enquanto a página estiver aberta */
  }
  listeners.forEach((listener) => listener());
}

/** Para useSyncExternalStore: avisa quando o grupo aberto muda (neste separador ou noutro). */
export function subscribeActiveGroup(listener) {
  listeners.add(listener);
  const onStorage = (e) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
