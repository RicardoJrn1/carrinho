"use client";

import { useState } from "react";
import { monthName } from "@/lib/budget";
import { formatEuro, plural } from "@/lib/format";

const PLOT_HEIGHT = 140; // px

/**
 * Gastos dos últimos meses em colunas (uma só série: sem legenda; o título diz o que é).
 *  - o mês atual leva o valor escrito por cima; os outros mostram-no ao tocar/passar (dica);
 *  - linha tracejada = orçamento mensal (um limite, não uma linha da grelha);
 *  - grelha em linhas finas e sólidas; tabela escondida para leitores de ecrã.
 * months: [{ month: "2026-12", total, trips }] do mais antigo para o atual.
 */
export default function MonthlyChart({ months, budget }) {
  const [active, setActive] = useState(null);
  const values = months.map((m) => Number(m.total) || 0);
  const budgetValue = Number(budget) || 0;
  const { top, ticks } = niceScale(Math.max(...values, budgetValue, 10));
  const y = (value) => (value / top) * PLOT_HEIGHT;
  const last = months.length - 1;

  return (
    <figure className="rounded-card bg-surface p-4 pt-5 shadow-soft ring-1 ring-line/60">
      <figcaption className="mb-4 flex items-baseline justify-between gap-2">
        <span className="heading text-lg">Gasto por mês</span>
        <span className="text-xs font-meta text-fg-3">últimos {months.length} meses</span>
      </figcaption>

      <div className="relative ml-9" style={{ height: PLOT_HEIGHT }} onPointerLeave={() => setActive(null)}>
        {/* Grelha + valores do eixo */}
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: y(t) }}>
            <span className="absolute -top-2 -left-9 w-8 text-right text-[10px] leading-none text-fg-3 tabular-nums">
              {compactEuro(t)}
            </span>
          </div>
        ))}

        {/* Orçamento: limite tracejado, com rótulo (à esquerda: o mês atual, à direita, leva o seu valor) */}
        {budgetValue > 0 && (
          <div className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-fg-2" style={{ bottom: y(budgetValue) }}>
            <span className="absolute bottom-1 left-1 rounded bg-surface px-1 text-[11px] font-strong text-fg-2">
              Orçamento {formatEuro(budgetValue)}
            </span>
          </div>
        )}

        {/* Colunas (a área de toque é a faixa inteira, maior do que a coluna) */}
        <div className="absolute inset-0 flex">
          {months.map((m, i) => {
            const h = y(values[i]);
            const isCurrent = i === last;
            return (
              <button
                key={m.month}
                type="button"
                className="relative flex flex-1 items-end justify-center outline-none focus-visible:bg-soft"
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                // Abre sempre (o "pointerenter" do mesmo toque já a abriu; alternar fechava-a logo).
                // Fecha ao tocar fora (blur) ou ao sair do gráfico.
                onClick={() => setActive(i)}
                aria-label={`${monthName(m.month)}: ${formatEuro(values[i])}, ${plural(m.trips, "compra", "compras")}`}
              >
                {values[i] > 0 && (
                  <span className="block w-full max-w-6 rounded-t-[4px] bg-chart" style={{ height: Math.max(h, 2) }} />
                )}
                {isCurrent && values[i] > 0 && active !== i && (
                  <span
                    className="absolute left-1/2 z-10 -translate-x-1/2 rounded bg-surface px-1 text-[11px] font-strong whitespace-nowrap text-fg tabular-nums"
                    style={{ bottom: h + 3 }}
                  >
                    {formatEuro(values[i])}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Dica do mês tocado */}
        {active != null && (
          <div
            role="status"
            className="pointer-events-none absolute z-20 -translate-y-2 rounded-control bg-primary px-2.5 py-1.5 text-xs whitespace-nowrap text-on-primary shadow-lift"
            style={{
              bottom: Math.min(y(values[active]), PLOT_HEIGHT - 30),
              ...tooltipX(active, months.length),
            }}
          >
            <span className="font-strong capitalize">{monthName(months[active].month)}</span> · {formatEuro(values[active])}
            <span className="opacity-75"> · {plural(months[active].trips, "compra", "compras")}</span>
          </div>
        )}
      </div>

      {/* Meses */}
      <div className="mt-2 ml-9 flex">
        {months.map((m, i) => (
          <span
            key={m.month}
            className={`flex-1 text-center text-[11px] capitalize ${i === last ? "font-strong text-fg" : "text-fg-3"}`}
          >
            {monthName(m.month, "short")}
          </span>
        ))}
      </div>

      {/* Os mesmos valores em tabela, para leitores de ecrã */}
      <table className="sr-only">
        <caption>Gasto por mês</caption>
        <thead>
          <tr>
            <th scope="col">Mês</th>
            <th scope="col">Total</th>
            <th scope="col">Compras</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m, i) => (
            <tr key={m.month}>
              <th scope="row">{monthName(m.month)}</th>
              <td>{formatEuro(values[i])}</td>
              <td>{m.trips}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/**
 * Escala com valores redondos para a grelha (ex.: máximo 22 € → 0 / 10 / 20 / 30 €;
 * 437 € → 0 / 200 / 400 / 600 €): passos de 1, 2 ou 5 × 10ⁿ, com ~3 intervalos.
 */
function niceScale(max) {
  const raw = max * 1.1;
  const rough = raw / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((s) => s * magnitude).find((s) => s >= rough);
  const top = Math.ceil(raw / step) * step;
  const ticks = [];
  for (let i = 0; i * step <= top + step / 1000; i++) ticks.push(Math.round(i * step * 100) / 100);
  return { top, ticks };
}

/** 0 / 250 € / 1,5 mil € — curto, para caber à esquerda da grelha. */
function compactEuro(value) {
  if (value >= 1000) return `${(value / 1000).toLocaleString("pt-PT", { maximumFractionDigits: 1 })} mil`;
  return `${Math.round(value)} €`;
}

/** A dica fica centrada na coluna, mas encostada à margem nas duas colunas de cada ponta (para não sair do cartão). */
function tooltipX(index, count) {
  const center = ((index + 0.5) / count) * 100;
  if (index <= 1) return { left: 0 };
  if (index >= count - 2) return { right: 0 };
  return { left: `${center}%`, transform: "translateX(-50%)" }; // o deslocamento vertical vem da classe
}
