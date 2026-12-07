"use client";

import { useSyncExternalStore } from "react";
import { connection } from "@/lib/connection";
import { outbox } from "@/lib/outbox";

/** { online, slow } — estado da ligação ao servidor (ver lib/connection.js). */
export function useConnection() {
  return useSyncExternalStore(connection.subscribe, connection.getSnapshot, connection.getServerSnapshot);
}

/** Número de alterações à espera de serem enviadas (ver lib/outbox.js). */
export function usePendingChanges() {
  return useSyncExternalStore(outbox.subscribe, outbox.pendingCount, () => 0);
}
