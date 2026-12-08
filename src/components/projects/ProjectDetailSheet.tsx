import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Circle, Plus, Trash2 } from "lucide-react";
import {
  InputCurrency,
  PayoutStatus,
  Project,
  ProjectPlatform,
  ProjectStatus,
} from "@/types/life-os";
import { useLifeOS } from "@/context/LifeOSContext";
import { fireCelebration } from "@/lib/celebrate";
import { cn, formatShortDate, getTodayIso } from "@/lib/utils";
import {
  convertToUsd,
  formatCurrency,
  formatCurrencyOptionLabel,
  formatFromUsd,
  getSecondaryCurrency,
  isZeroDecimalCurrency,
} from "@/services/currency";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

const DEFAULT_PLATFORMS: ProjectPlatform[] = [
  "Gumroad",
  "Etsy",
  "Lemon Squeezy",
  "YouTube",
  "TikTok",
  "Upwork",
  "Other",
];
const PAYOUT_STATUSES: PayoutStatus[] = ["Platform Balance", "Paid Out"];

interface ProjectDetailSheetProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProjectDetailSheet({
  project,
  open,
  onOpenChange,
}: ProjectDetailSheetProps) {
  const {
    data,
    theme,
    exchangeRates,
    addProjectSale,
    toggleSalePayout,
    deleteProjectSale,
    restoreProjectSale,
    updateProject,
  } = useLifeOS();

  const [purchaseDate, setPurchaseDate] = useState(getTodayIso());
  const [platform, setPlatform] = useState<ProjectPlatform>(
    project?.platform ?? "Gumroad"
  );
  const [qty, setQty] = useState("1");
  const [amountInput, setAmountInput] = useState("");
  const [saleCurrency, setSaleCurrency] = useState<InputCurrency>(
    data.displayCurrency
  );
  const [payoutStatus, setPayoutStatus] =
    useState<PayoutStatus>("Platform Balance");
  const [payoutDate, setPayoutDate] = useState("");

  const totals = useMemo(() => {
    if (!project) return { gross: 0, paidOut: 0, balance: 0 };
    return project.sales.reduce(
      (acc, s) => {
        acc.gross += s.amountUsd;
        if (s.payoutStatus === "Paid Out") {
          acc.paidOut += s.amountUsd;
        } else {
          acc.balance += s.amountUsd;
        }
        return acc;
      },
      { gross: 0, paidOut: 0, balance: 0 }
    );
  }, [project]);

  if (!project) return null;

  const secondaryCurrency = getSecondaryCurrency(
    data.displayCurrency,
    data.activeCurrencies
  );
  const platformOptions = Array.from(
    new Set([
      ...(project.platform ? [project.platform] : []),
      ...DEFAULT_PLATFORMS,
    ])
  );

  const handleAddSale = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountInput);
    const numericQty = Math.max(1, Number(qty) || 1);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return;

    const amountUsd = convertToUsd(
      numericAmount,
      saleCurrency,
      exchangeRates.rates
    );

    addProjectSale(project.id, {
      purchaseDate: purchaseDate || getTodayIso(),
      platform,
      qty: numericQty,
      amountUsd,
      originalCurrency: saleCurrency,
      originalAmount: numericAmount,
      payoutStatus,
      payoutDate:
        payoutStatus === "Paid Out"
          ? payoutDate || getTodayIso()
          : undefined,
    });
    setAmountInput("");
    setQty("1");
    setPayoutDate("");
    fireCelebration(theme);
    toast.success("Sale logged!");
  };

  const handleDeleteSale = (saleId: string) => {
    const removed = deleteProjectSale(project.id, saleId);
    if (!removed) return;
    toast("Sale removed", {
      action: {
        label: "Undo",
        onClick: () =>
          restoreProjectSale(project.id, removed.item, removed.index),
      },
    });
  };

  const timelineSteps = [
    {
      label: "Start",
      date: project.startDate,
      reached: Boolean(project.startDate),
    },
    {
      label: "Target",
      date: project.targetDate,
      reached:
        project.status === "Test" ||
        project.status === "Live" ||
        Boolean(project.liveDate),
    },
    {
      label: "Live",
      date: project.liveDate,
      reached: project.status === "Live" || Boolean(project.liveDate),
    },
  ];

  const statuses: ProjectStatus[] = ["Idea", "Build", "Test", "Live"];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto p-0">
        <SheetHeader>
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle>{project.name}</SheetTitle>
            <Badge variant={project.status === "Live" ? "accent" : "default"}>
              {project.status}
            </Badge>
          </div>
          <SheetDescription>
            {project.category} · {project.platform} ·{" "}
            {project.priceUsd > 0
              ? formatFromUsd(
                  project.priceUsd,
                  data.displayCurrency,
                  exchangeRates.rates
                )
              : "AdSense / Custom"}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 p-5">
          {/* Quick Status Update */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              Current Stage
            </span>
            <div className="flex items-center gap-1">
              {statuses.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    updateProject(project.id, {
                      status: st,
                      liveDate:
                        st === "Live" && !project.liveDate
                          ? getTodayIso()
                          : project.liveDate,
                    });
                  }}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                    project.status === st
                      ? "bg-[var(--accent)] text-[var(--accent-ink)] font-semibold"
                      : "text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* a) Visual Production Timeline */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold tracking-[-0.015em] text-[var(--text-secondary)]">
                Timeline
              </h4>
              {project.notes ? (
                <span className="truncate text-[11px] text-[var(--text-muted)]">
                  {project.notes}
                </span>
              ) : null}
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] p-4">
              <div className="relative flex items-center justify-between">
                <div className="absolute left-4 right-4 top-3 h-0.5 bg-[var(--border-subtle)]" />
                <div
                  className="absolute left-4 top-3 h-0.5 bg-[var(--accent)] transition-[width] duration-300"
                  style={{
                    width:
                      project.status === "Live"
                        ? "calc(100% - 2rem)"
                        : project.status === "Test"
                          ? "50%"
                          : "15%",
                  }}
                />
                {timelineSteps.map((step) => (
                  <div
                    key={step.label}
                    className="relative z-10 flex flex-col items-center gap-1.5 bg-[var(--bg-surface)] px-2"
                  >
                    {step.reached ? (
                      <CheckCircle2 className="h-6 w-6 text-[var(--accent)]" />
                    ) : (
                      <Circle className="h-6 w-6 text-[var(--handle-muted)]" />
                    )}
                    <span className="text-[11px] font-medium text-[var(--text-primary)]">
                      {step.label}
                    </span>
                    <span className="tabular-nums text-[10px] text-[var(--text-muted)]">
                      {formatShortDate(step.date)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Totals Summary */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-[var(--border-subtle)] p-3">
              <span className="text-[10px] text-[var(--text-muted)]">
                Gross Revenue
              </span>
              <p className="mt-1 tabular-nums text-sm font-semibold text-[var(--accent)]">
                {formatFromUsd(
                  totals.gross,
                  data.displayCurrency,
                  exchangeRates.rates
                )}
              </p>
              <p className="tabular-nums text-[10px] text-[var(--text-muted)]">
                {formatFromUsd(
                  totals.gross,
                  secondaryCurrency,
                  exchangeRates.rates
                )}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] p-3">
              <span className="text-[10px] text-[var(--text-muted)]">
                Paid Out
              </span>
              <p className="mt-1 tabular-nums text-sm font-semibold">
                {formatFromUsd(
                  totals.paidOut,
                  data.displayCurrency,
                  exchangeRates.rates
                )}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] p-3">
              <span className="text-[10px] text-[var(--text-muted)]">
                Platform Balance
              </span>
              <p className="mt-1 tabular-nums text-sm font-semibold text-[var(--warm)]">
                {formatFromUsd(
                  totals.balance,
                  data.displayCurrency,
                  exchangeRates.rates
                )}
              </p>
            </div>
          </div>

          {/* b) Sales & Payouts */}
          <section className="space-y-3">
            <h4 className="text-xs font-semibold tracking-[-0.015em] text-[var(--text-secondary)]">
              Sales & Payouts
            </h4>

            {/* Add Sale Form */}
            <form
              onSubmit={handleAddSale}
              className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
            >
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-medium text-[var(--text-muted)]">
                    Purchase Date
                  </label>
                  <Input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-medium text-[var(--text-muted)]">
                    Platform
                  </label>
                  <Select
                    value={platform}
                    onChange={(e) =>
                      setPlatform(e.target.value as ProjectPlatform)
                    }
                  >
                    {platformOptions.map((pl) => (
                      <option key={pl} value={pl}>
                        {pl}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-medium text-[var(--text-muted)]">
                    Qty
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-medium text-[var(--text-muted)]">
                    Currency
                  </label>
                  <Select
                    value={saleCurrency}
                    onChange={(e) =>
                      setSaleCurrency(e.target.value as InputCurrency)
                    }
                  >
                    {Array.from(
                      new Set([...data.activeCurrencies, saleCurrency])
                    ).map((cur) => (
                      <option key={cur} value={cur}>
                        {formatCurrencyOptionLabel(cur)}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-end">
                <div className="space-y-1">
                  <label className="text-[10px] font-medium text-[var(--text-muted)]">
                    Amount ({saleCurrency})
                  </label>
                  <Input
                    type="number"
                    step={isZeroDecimalCurrency(saleCurrency) ? "1" : "0.01"}
                    min={isZeroDecimalCurrency(saleCurrency) ? "1" : "0.01"}
                    required
                    placeholder={
                      isZeroDecimalCurrency(saleCurrency) ? "150000" : "29.00"
                    }
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-medium text-[var(--text-muted)]">
                    Payout Status
                  </label>
                  <Select
                    value={payoutStatus}
                    onChange={(e) =>
                      setPayoutStatus(e.target.value as PayoutStatus)
                    }
                  >
                    {PAYOUT_STATUSES.map((ps) => (
                      <option key={ps} value={ps}>
                        {ps}
                      </option>
                    ))}
                  </Select>
                </div>
                {payoutStatus === "Paid Out" ? (
                  <div className="space-y-1">
                    <label className="text-[10px] font-medium text-[var(--text-muted)]">
                      Payout Date
                    </label>
                    <Input
                      type="date"
                      value={payoutDate}
                      onChange={(e) => setPayoutDate(e.target.value)}
                    />
                  </div>
                ) : (
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    className="w-full"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Sale
                  </Button>
                )}
              </div>

              {payoutStatus === "Paid Out" ? (
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  className="w-full"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Sale
                </Button>
              ) : null}
            </form>

            {/* Ledger Rows */}
            {project.sales.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-5 text-center text-xs text-[var(--text-muted)]">
                No sales recorded for this project yet.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)]">
                {project.sales.map((sale) => (
                  <div
                    key={sale.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-nums font-semibold">
                          {formatFromUsd(
                            sale.amountUsd,
                            data.displayCurrency,
                            exchangeRates.rates
                          )}
                        </span>
                        {sale.originalCurrency &&
                        sale.originalAmount !== undefined &&
                        sale.originalCurrency !== data.displayCurrency ? (
                          <span className="tabular-nums text-[10px] text-[var(--text-muted)]">
                            (
                            {formatCurrency(
                              sale.originalAmount,
                              sale.originalCurrency
                            )}
                            )
                          </span>
                        ) : null}
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {sale.qty}x · {sale.platform}
                        </span>
                      </div>
                      <p className="mt-0.5 tabular-nums text-[10px] text-[var(--text-muted)]">
                        Purchased {formatShortDate(sale.purchaseDate)}
                        {sale.payoutStatus === "Paid Out" && sale.payoutDate
                          ? ` · Paid out ${formatShortDate(sale.payoutDate)}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSalePayout(project.id, sale.id)}
                        title="Click to switch payout status"
                        className="cursor-pointer"
                      >
                        <Badge
                          variant={
                            sale.payoutStatus === "Paid Out"
                              ? "accent"
                              : "amber"
                          }
                        >
                          {sale.payoutStatus}
                        </Badge>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSale(sale.id)}
                        aria-label="Delete sale record"
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--priority)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
