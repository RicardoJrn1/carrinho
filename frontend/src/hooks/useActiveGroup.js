"use client";

import { useSyncExternalStore } from "react";
import { useGroups } from "@/hooks/useApi";
import { getActiveGroupId, setActiveGroupId, subscribeActiveGroup } from "@/lib/groups";

/**
 * Grupo aberto neste dispositivo: o último escolhido (ou o da última lista aberta); se já não existir, o primeiro.
 * Devolve { groups, group, groupId, setGroupId }.
 */
export function useActiveGroup() {
  const { data: groups } = useGroups();
  const stored = useSyncExternalStore(subscribeActiveGroup, getActiveGroupId, () => null);
  const group = groups?.find((g) => g.id === stored) ?? groups?.[0] ?? null;
  return { groups: groups ?? [], group, groupId: group?.id ?? null, setGroupId: setActiveGroupId };
}
