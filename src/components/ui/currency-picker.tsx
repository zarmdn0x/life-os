import { useMemo, useState } from "react";
import { m } from "framer-motion";
import { Check, Plus, Search, X } from "lucide-react";
import { DisplayCurrency } from "@/types/life-os";
import {
  getAvailableCurrencies,
  getCurrencyName,
  getCurrencySymbol,
  MAX_ACTIVE_CURRENCIES,
  WorldCurrencyOption,
} from "@/services/currency";
import { IOS_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

export interface CurrencyPickerProps {
  activeCurrencies: DisplayCurrency[];
  rates: Record<string, number>;
  onToggleCurrency: (code: DisplayCurrency) => boolean | void;
  surface?: "canvas" | "surface";
  testIdPrefix?: string;
}

export function CurrencyPicker({
  activeCurrencies,
  rates,
  onToggleCurrency,
  surface = "canvas",
  testIdPrefix,
}: CurrencyPickerProps) {
  const [query, setQuery] = useState("");

  const availableCurrencies = useMemo(
    () => getAvailableCurrencies(rates),
    [rates]
  );

  const popularCurrencies = useMemo(
    () => availableCurrencies.filter((c) => c.isPopular),
    [availableCurrencies]
  );

  const trimmedQuery = query.trim();

  const filteredCurrencies = useMemo(() => {
    if (!trimmedQuery) return [] as WorldCurrencyOption[];
    const upperQ = trimmedQuery.toUpperCase();
    const lowerQ = trimmedQuery.toLowerCase();

    const scored: { item: WorldCurrencyOption; score: number }[] = [];

    for (const item of availableCurrencies) {
      const lowerName = item.name.toLowerCase();
      const lowerSym = item.symbol.toLowerCase();

      let score = -1;
      if (item.code === upperQ) {
        score = 0;
      } else if (item.code.startsWith(upperQ)) {
        score = 1;
      } else if (lowerName.startsWith(lowerQ)) {
        score = 2;
      } else if (lowerName.includes(` ${lowerQ}`)) {
        score = 3;
      } else if (
        item.code.includes(upperQ) ||
        lowerName.includes(lowerQ) ||
        lowerSym === lowerQ ||
        lowerSym.includes(lowerQ)
      ) {
        score = 4;
      }

      if (score !== -1) {
        scored.push({ item, score });
      }
    }

    scored.sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      if (a.item.isPopular !== b.item.isPopular) {
        return a.item.isPopular ? -1 : 1;
      }
      return a.item.code.localeCompare(b.item.code);
    });

    return scored.map((entry) => entry.item);
  }, [availableCurrencies, trimmedQuery]);

  const atLimit = activeCurrencies.length >= MAX_ACTIVE_CURRENCIES;

  const handleSelectFromSearch = (code: DisplayCurrency) => {
    const alreadyActive = activeCurrencies.includes(code);
    const result = onToggleCurrency(code);
    // Clear search after successfully adding a new currency so the user sees the new chip immediately
    if (!alreadyActive && result !== false) {
      setQuery("");
    }
  };

  const itemSurfaceClass =
    surface === "surface"
      ? "bg-[var(--bg-surface)]"
      : "bg-[var(--bg-canvas)]";

  return (
    <div
      data-vaul-no-drag
      onPointerDown={(e) => e.stopPropagation()}
      className="space-y-2.5"
    >
      {/* Selected Currencies as Removable Chips (Max 4) */}
      <div
        data-testid={
          testIdPrefix
            ? `${testIdPrefix}-selected-currencies`
            : "selected-currencies"
        }
        className="flex flex-wrap items-center gap-1.5"
      >
        {activeCurrencies.map((code) => {
          const sym = getCurrencySymbol(code);
          const name = getCurrencyName(code);
          return (
            <m.button
              key={code}
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={IOS_SPRING}
              data-testid={
                testIdPrefix
                  ? `${testIdPrefix}-currency-chip-${code}`
                  : `currency-chip-${code}`
              }
              title={`Remove ${code} (${name})`}
              aria-label={`Remove ${code} (${name})`}
              onClick={() => onToggleCurrency(code)}
              className="group inline-flex items-center gap-1 rounded-full border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] py-1 pl-2.5 pr-1.5 text-[11px] font-semibold tabular-nums text-[var(--accent-soft-text)] transition-colors hover:border-[var(--accent)]/60 cursor-pointer"
            >
              <span>{code}</span>
              {sym && sym !== code ? (
                <span className="font-normal opacity-75">{sym}</span>
              ) : null}
              <span className="ml-0.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full transition-colors group-hover:bg-[var(--accent)]/15">
                <X className="h-2.5 w-2.5" />
              </span>
            </m.button>
          );
        })}
      </div>

      {/* Compact World Currency Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
        <Input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && query) {
              e.stopPropagation();
              setQuery("");
            } else if (e.key === "Enter") {
              e.preventDefault();
            }
          }}
          placeholder="Search currency, e.g. VND, INR, BRL, GBP..."
          aria-label="Search world currencies"
          data-testid={
            testIdPrefix
              ? `${testIdPrefix}-currency-search`
              : "currency-search"
          }
          className={cn("h-8 pl-8 pr-8 text-xs", itemSurfaceClass)}
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear currency search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {/* Live Search Results OR Popular Quick-Picks */}
      {trimmedQuery ? (
        <div
          role="listbox"
          aria-label="Matching currencies"
          className={cn(
            "max-h-40 space-y-0.5 overflow-y-auto overscroll-contain rounded-xl border border-[var(--border-subtle)] p-1",
            itemSurfaceClass
          )}
        >
          {filteredCurrencies.length === 0 ? (
            <p className="px-2.5 py-3 text-center text-[11px] text-[var(--text-muted)]">
              No currencies match &ldquo;{trimmedQuery}&rdquo;
            </p>
          ) : (
            filteredCurrencies.map((opt) => {
              const active = activeCurrencies.includes(opt.code);
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  data-testid={
                    testIdPrefix
                      ? `${testIdPrefix}-currency-result-${opt.code}`
                      : `currency-result-${opt.code}`
                  }
                  onClick={() => handleSelectFromSearch(opt.code)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]"
                      : "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]",
                    !active && atLimit && "opacity-65"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="w-9 shrink-0 tabular-nums text-[11px] font-semibold">
                      {opt.code}
                    </span>
                    <span className="truncate text-[11px] text-[var(--text-secondary)]">
                      {opt.name}
                    </span>
                    {opt.symbol && opt.symbol !== opt.code ? (
                      <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                        {opt.symbol}
                      </span>
                    ) : null}
                  </div>
                  {active ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                  ) : (
                    <Plus className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                  )}
                </button>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium text-[var(--text-muted)]">
              Popular quick-picks
            </span>
            <span className="tabular-nums text-[10px] text-[var(--text-muted)]">
              {availableCurrencies.length} currencies available
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {popularCurrencies.map((opt) => {
              const active = activeCurrencies.includes(opt.code);
              return (
                <m.button
                  key={opt.code}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={IOS_SPRING}
                  data-testid={
                    testIdPrefix
                      ? `${testIdPrefix}-currency-${opt.code}`
                      : `currency-${opt.code}`
                  }
                  aria-pressed={active}
                  title={`${opt.code} — ${opt.name}`}
                  onClick={() => onToggleCurrency(opt.code)}
                  className={cn(
                    "flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-medium tabular-nums transition-colors cursor-pointer",
                    active
                      ? "border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)] font-semibold"
                      : cn(
                          "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]",
                          itemSurfaceClass
                        )
                  )}
                >
                  {active ? (
                    <Check className="h-2.5 w-2.5 shrink-0" />
                  ) : null}
                  <span>{opt.code}</span>
                </m.button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
