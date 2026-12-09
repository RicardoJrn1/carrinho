"use client";

import { FolderCog } from "lucide-react";

/**
 * Separadores dos grupos na página inicial (ex.: «Casa · 3», «Viagem · 1») e um botão para os gerir.
 * counts: Map groupId → número de listas.
 */
export default function GroupTabs({ groups, activeId, counts, onChange, onManage }) {
  return (
    <div className="-mx-4 mb-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      <div role="tablist" aria-label="Grupos" className="flex shrink-0 gap-2">
        {groups.map((g) => {
          const active = g.id === activeId;
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(g.id)}
              className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-strong transition-colors
                ${active ? "bg-primary text-on-primary" : "border border-line bg-surface text-fg-2 hover:bg-soft"}`}
            >
              {g.name}
              <span className={`tabular-nums ${active ? "opacity-80" : "text-fg-3"}`}>{counts.get(g.id) ?? 0}</span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={onManage}
        className="flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-line px-3.5 text-sm font-strong text-fg-2 hover:bg-soft"
      >
        <FolderCog className="h-4 w-4" /> Grupos
      </button>
    </div>
  );
}
