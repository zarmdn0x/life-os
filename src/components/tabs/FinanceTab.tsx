import { useMemo, useState } from "react";
import { m } from "framer-motion";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Download,
  ExternalLink,
  Link2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { ThemeMode, useLifeOS } from "@/context/LifeOSContext";
import { InputCurrency } from "@/types/life-os";
import { downloadFinanceCsv } from "@/lib/backup";
import {
  cn,
  formatMonthLabel,
  formatShortDate,
  getTodayIso,
  offsetMonthsIso,
} from "@/lib/utils";
import {
  convertFromUsd,
  convertToUsd,
  formatCurrency,
  formatCurrencyOptionLabel,
  formatFromUsd,
  getRateForCurrency,
  getSecondaryCurrency,
  isZeroDecimalCurrency,
} from "@/services/currency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const CHART_COLORS: Record<
  ThemeMode,
  { revenue: string; expenses: string; tick: string }
> = {
  sunny: { revenue: "#2563EB", expenses: "#94A3B8", tick: "#64748B" },
  "lively-dark": { revenue: "#38BDF8", expenses: "#64748B", tick: "#94A3B8" },
};

export function FinanceTab() {
  const {
    data,
    theme,
    setDisplayCurrency,
    exchangeRates,
    isRefreshingRates,
    refreshExchangeRates,
    setMonthlyBudgetUsd,
    addExpense,
    deleteExpense,
    restoreExpense,
    deleteSalaryLog,
    restoreSalaryLog,
    addQuickLink,
    deleteQuickLink,
    restoreQuickLink,
  } = useLifeOS();

  // Add Expense modal/drawer state
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expDate, setExpDate] = useState(getTodayIso());
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState("Tools");
  const fallbackNonUsd =
    data.activeCurrencies.find((c) => c !== "USD") ?? "IDR";
  const [expCurrency, setExpCurrency] = useState<InputCurrency>(
    data.displayCurrency === "USD" && data.activeCurrencies.includes("USD")
      ? "USD"
      : data.displayCurrency
  );
  const [expAmount, setExpAmount] = useState("");

  // Quick Link modal state
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkLabel, setLinkLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkGroup, setLinkGroup] = useState("Workspace");
  const [showAnalytics, setShowAnalytics] = useState(false);

  const displayCurrencies = data.activeCurrencies;
  const secondaryCurrency = useMemo(
    () => getSecondaryCurrency(data.displayCurrency, data.activeCurrencies),
    [data.displayCurrency, data.activeCurrencies]
  );
  const rateDisplayCurrency = useMemo(
    () =>
      data.displayCurrency === "USD" ? fallbackNonUsd : data.displayCurrency,
    [data.displayCurrency, fallbackNonUsd]
  );
  const displayZeroDec = useMemo(
    () => isZeroDecimalCurrency(data.displayCurrency),
    [data.displayCurrency]
  );
  const formattedRate = useMemo(() => {
    const rate = getRateForCurrency(rateDisplayCurrency, exchangeRates.rates);
    return isZeroDecimalCurrency(rateDisplayCurrency)
      ? Math.round(rate).toLocaleString()
      : rate.toLocaleString(undefined, {
          maximumFractionDigits: rate < 1 ? 4 : 2,
        });
  }, [exchangeRates.rates, rateDisplayCurrency]);

  const financialSummary = useMemo(() => {
    let grossUsd = 0;
    let paidOutUsd = 0;
    let platformBalanceUsd = 0;

    const projectTotals = data.projects.map((p) => {
      const revenueUsd = p.sales.reduce((sum, s) => {
        grossUsd += s.amountUsd;
        if (s.payoutStatus === "Paid Out") {
          paidOutUsd += s.amountUsd;
        } else {
          platformBalanceUsd += s.amountUsd;
        }
        return sum + s.amountUsd;
      }, 0);
      return {
        id: p.id,
        name: p.name,
        platform: p.platform,
        revenueUsd,
      };
    });

    const salaryLogs = data.salaryLogs ?? [];
    const salaryTotalUsd = salaryLogs.reduce((sum, s) => sum + s.amountUsd, 0);
    grossUsd += salaryTotalUsd;
    paidOutUsd += salaryTotalUsd;

    const totalExpensesUsd = data.expenses.reduce(
      (sum, e) => sum + e.amountUsd,
      0
    );

    const currentMonthKey = getTodayIso().slice(0, 7);
    const currentMonthExpensesUsd = data.expenses
      .filter((e) => e.date.startsWith(currentMonthKey))
      .reduce((sum, e) => sum + e.amountUsd, 0);

    const netProfitUsd = grossUsd - totalExpensesUsd;

    return {
      grossUsd,
      paidOutUsd,
      platformBalanceUsd,
      salaryTotalUsd,
      salaryLogs,
      totalExpensesUsd,
      currentMonthExpensesUsd,
      netProfitUsd,
      projectTotals: projectTotals.sort((a, b) => b.revenueUsd - a.revenueUsd),
    };
  }, [data.projects, data.expenses, data.salaryLogs]);

  const monthlyChartData = useMemo(() => {
    const months = [
      offsetMonthsIso(-3, 1).slice(0, 7),
      offsetMonthsIso(-2, 1).slice(0, 7),
      offsetMonthsIso(-1, 1).slice(0, 7),
      getTodayIso().slice(0, 7),
    ];

    const map = new Map<
      string,
      { month: string; revenueUsd: number; expensesUsd: number }
    >();
    months.forEach((m) => {
      map.set(m, { month: formatMonthLabel(m), revenueUsd: 0, expensesUsd: 0 });
    });

    data.projects.forEach((p) => {
      p.sales.forEach((s) => {
        const key = s.purchaseDate.slice(0, 7);
        const existing = map.get(key);
        if (existing) {
          existing.revenueUsd += s.amountUsd;
        }
      });
    });

    (data.salaryLogs ?? []).forEach((log) => {
      const existing = map.get(log.month);
      if (existing) {
        existing.revenueUsd += log.amountUsd;
      }
    });

    data.expenses.forEach((e) => {
      const key = e.date.slice(0, 7);
      const existing = map.get(key);
      if (existing) {
        existing.expensesUsd += e.amountUsd;
      }
    });

    return months.map((m) => {
      const row = map.get(m)!;
      const rev = convertFromUsd(
        row.revenueUsd,
        data.displayCurrency,
        exchangeRates.rates
      );
      const exp = convertFromUsd(
        row.expensesUsd,
        data.displayCurrency,
        exchangeRates.rates
      );
      return {
        month: row.month,
        revenue: displayZeroDec
          ? Math.round(rev)
          : Number(rev.toFixed(2)),
        expenses: displayZeroDec
          ? Math.round(exp)
          : Number(exp.toFixed(2)),
      };
    });
  }, [
    data.projects,
    data.expenses,
    data.salaryLogs,
    data.displayCurrency,
    displayZeroDec,
    exchangeRates.rates,
  ]);

  const budgetUsagePct =
    data.monthlyBudgetUsd > 0
      ? Math.min(
          100,
          Math.round(
            (financialSummary.currentMonthExpensesUsd / data.monthlyBudgetUsd) *
              100
          )
        )
      : 0;

  const displayedBudgetValue = useMemo(() => {
    const converted = convertFromUsd(
      data.monthlyBudgetUsd,
      data.displayCurrency,
      exchangeRates.rates
    );
    return displayZeroDec
      ? Math.round(converted)
      : Number(converted.toFixed(2));
  }, [
    data.monthlyBudgetUsd,
    data.displayCurrency,
    displayZeroDec,
    exchangeRates.rates,
  ]);

  const handleBudgetChange = (rawVal: number) => {
    if (!Number.isFinite(rawVal) || rawVal < 0) return;
    const rate = getRateForCurrency(data.displayCurrency, exchangeRates.rates);
    setMonthlyBudgetUsd(rawVal / rate);
  };

  const handleRefreshRates = async () => {
    const res = await refreshExchangeRates(true);
    if (res.ok) {
      toast.success("Daily rates updated", { description: res.message });
    } else {
      toast("Using cached rates", { description: res.message });
    }
  };

  const handleExportCsv = () => {
    const rowCount = downloadFinanceCsv(data, exchangeRates.rates);
    toast.success("Finance CSV exported", {
      description:
        rowCount > 0
          ? `Saved ${rowCount} entries to solace-finance.csv`
          : "Saved empty template to solace-finance.csv",
    });
  };

  const openExpenseDrawer = () => {
    setExpCurrency(data.displayCurrency);
    setExpDate(getTodayIso());
    setExpTitle("");
    setExpAmount("");
    setExpenseModalOpen(true);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(expAmount);
    if (
      !expTitle.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return;
    }
    const amountUsd = convertToUsd(
      numericAmount,
      expCurrency,
      exchangeRates.rates
    );

    addExpense({
      date: expDate || getTodayIso(),
      title: expTitle.trim(),
      category: expCategory.trim() || "General",
      amountUsd,
      originalCurrency: expCurrency,
      originalAmount: numericAmount,
    });
    setExpTitle("");
    setExpAmount("");
    setExpenseModalOpen(false);
    toast.success("Expense saved");
  };

  const handleDeleteExpense = (id: string) => {
    const removed = deleteExpense(id);
    if (!removed) return;
    toast("Expense removed", {
      description: removed.item.title,
      action: {
        label: "Undo",
        onClick: () => restoreExpense(removed.item, removed.index),
      },
    });
  };

  const handleDeleteLink = (id: string) => {
    const removed = deleteQuickLink(id);
    if (!removed) return;
    toast("Shortcut removed", {
      description: removed.item.label,
      action: {
        label: "Undo",
        onClick: () => restoreQuickLink(removed.item, removed.index),
      },
    });
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkLabel.trim() || !linkUrl.trim()) return;
    const normalizedUrl =
      linkUrl.startsWith("http://") || linkUrl.startsWith("https://")
        ? linkUrl.trim()
        : `https://${linkUrl.trim()}`;
    addQuickLink({
      label: linkLabel.trim(),
      url: normalizedUrl,
      group: linkGroup.trim() || undefined,
    });
    setLinkLabel("");
    setLinkUrl("");
    setLinkModalOpen(false);
  };

  const chartPalette = data.lowEnergyMode
    ? {
        ...CHART_COLORS[theme],
        revenue: theme === "lively-dark" ? "#FBBF24" : "#D97706",
      }
    : CHART_COLORS[theme];

  return (
    <div className="space-y-4">
      {/* Multi-Currency & Daily Exchange Rate Bar */}
      <Card>
        <CardContent className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-fit rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
            {displayCurrencies.map((cur) => {
              const active = data.displayCurrency === cur;
              return (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setDisplayCurrency(cur)}
                  className={cn(
                    "relative rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                    active
                      ? "text-[var(--accent-ink)] font-semibold"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {active ? (
                    <m.span
                      layoutId="finance-currency-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                    />
                  ) : null}
                  <span className="relative z-10">{cur}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2.5 sm:justify-end">
            <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
              1 USD = {formattedRate} {rateDisplayCurrency} ·{" "}
              {exchangeRates.lastUpdatedAt
                ? `Updated ${new Date(exchangeRates.lastUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                : "Offline fallback"}
            </span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              data-testid="finance-export-csv"
              className="h-8 shrink-0 rounded-full px-3 text-[11px]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleRefreshRates}
              disabled={isRefreshingRates}
              aria-label="Refresh exchange rates"
              title="Refresh exchange rates"
              data-testid="finance-refresh-rates"
              className="h-8 w-8 shrink-0 rounded-full"
            >
              <RefreshCw
                className={cn(
                  "h-3.5 w-3.5",
                  isRefreshingRates && "animate-spin"
                )}
              />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3.5">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Gross Revenue
            </span>
            <div className="mt-1 tabular-nums text-lg font-semibold tracking-[-0.015em] text-[var(--accent)]">
              {formatFromUsd(
                financialSummary.grossUsd,
                data.displayCurrency,
                exchangeRates.rates
              )}
            </div>
            <p className="mt-0.5 tabular-nums text-[11px] text-[var(--text-muted)]">
              {formatFromUsd(
                financialSummary.grossUsd,
                secondaryCurrency,
                exchangeRates.rates
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Paid Out vs. Balance
            </span>
            <div className="mt-1 tabular-nums text-lg font-semibold tracking-[-0.015em]">
              {formatFromUsd(
                financialSummary.paidOutUsd,
                data.displayCurrency,
                exchangeRates.rates
              )}
            </div>
            <p className="mt-0.5 tabular-nums text-[11px] text-[var(--warm)]">
              {formatFromUsd(
                financialSummary.platformBalanceUsd,
                data.displayCurrency,
                exchangeRates.rates
              )}{" "}
              on platforms
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Total Expenses
            </span>
            <div className="mt-1 tabular-nums text-lg font-semibold tracking-[-0.015em]">
              {formatFromUsd(
                financialSummary.totalExpensesUsd,
                data.displayCurrency,
                exchangeRates.rates
              )}
            </div>
            <p className="mt-0.5 tabular-nums text-[11px] text-[var(--text-muted)]">
              This month:{" "}
              {formatFromUsd(
                financialSummary.currentMonthExpensesUsd,
                data.displayCurrency,
                exchangeRates.rates
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Net Profit
            </span>
            <div
              className={cn(
                "mt-1 tabular-nums text-lg font-semibold tracking-[-0.015em]",
                financialSummary.netProfitUsd >= 0
                  ? "text-[var(--accent)]"
                  : "text-[var(--priority)]"
              )}
            >
              {formatFromUsd(
                financialSummary.netProfitUsd,
                data.displayCurrency,
                exchangeRates.rates
              )}
            </div>
            <p className="mt-0.5 tabular-nums text-[11px] text-[var(--text-muted)]">
              {formatFromUsd(
                financialSummary.netProfitUsd,
                secondaryCurrency,
                exchangeRates.rates
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Chart + Revenue Breakdown (gently collapsible in Low-Energy Mode) */}
      {data.lowEnergyMode ? (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAnalytics((v) => !v)}
          >
            {showAnalytics ? "Hide detailed analytics" : "Show detailed analytics"}
          </Button>
        </div>
      ) : null}

      {!data.lowEnergyMode || showAnalytics ? (
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="min-w-0 lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle>
              Monthly Revenue vs. Expenses ({data.displayCurrency})
            </CardTitle>
            <p className="text-[11px] text-[var(--text-muted)]">
              Last 4 months across all your active projects
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyChartData}
                  margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="rgba(100,116,139,0.18)"
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: chartPalette.tick }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    width={64}
                    tick={{ fontSize: 11, fill: chartPalette.tick }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      formatCurrency(Number(v), data.displayCurrency, {
                        compact: true,
                      })
                    }
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(100,116,139,0.08)" }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs shadow-sm">
                          <p className="font-medium text-[var(--text-primary)]">
                            {label}
                          </p>
                          {payload.map((entry) => (
                            <p
                              key={entry.name}
                              className="mt-0.5 tabular-nums text-[11px]"
                              style={{ color: entry.color }}
                            >
                              {entry.name}:{" "}
                              {formatCurrency(
                                Number(entry.value ?? 0),
                                data.displayCurrency
                              )}
                            </p>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="revenue"
                    name="Revenue"
                    fill={chartPalette.revenue}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="expenses"
                    name="Expenses"
                    fill={chartPalette.expenses}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Income Breakdown (Projects + Salary) */}
        <Card className="min-w-0 lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle>
              {financialSummary.salaryTotalUsd > 0
                ? "Income Breakdown"
                : "Revenue by Project"}
            </CardTitle>
            <p className="text-[11px] text-[var(--text-muted)]">
              {financialSummary.salaryTotalUsd > 0
                ? "Projects and logged salary"
                : "Sales across your storefronts"}
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {financialSummary.salaryTotalUsd > 0 ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium">
                    Monthly Salary{" "}
                    <span className="text-[11px] text-[var(--text-muted)]">
                      · {data.career?.company || "Day Job"}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums font-semibold text-[var(--accent)]">
                    {formatFromUsd(
                      financialSummary.salaryTotalUsd,
                      data.displayCurrency,
                      exchangeRates.rates
                    )}{" "}
                    <span className="text-[10px] font-normal text-[var(--text-muted)]">
                      (
                      {financialSummary.grossUsd > 0
                        ? Math.round(
                            (financialSummary.salaryTotalUsd /
                              financialSummary.grossUsd) *
                              100
                          )
                        : 0}
                      %)
                    </span>
                  </span>
                </div>
                <Progress
                  value={
                    financialSummary.grossUsd > 0
                      ? Math.round(
                          (financialSummary.salaryTotalUsd /
                            financialSummary.grossUsd) *
                            100
                        )
                      : 0
                  }
                />
              </div>
            ) : null}

            {financialSummary.projectTotals.length === 0 &&
            financialSummary.salaryTotalUsd === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No income logged yet.
              </p>
            ) : (
              financialSummary.projectTotals.map((p) => {
                const share =
                  financialSummary.grossUsd > 0
                    ? Math.round(
                        (p.revenueUsd / financialSummary.grossUsd) * 100
                      )
                    : 0;
                return (
                  <div key={p.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium">
                        {p.name}{" "}
                        <span className="text-[11px] text-[var(--text-muted)]">
                          · {p.platform}
                        </span>
                      </span>
                      <span className="shrink-0 tabular-nums font-semibold text-[var(--accent)]">
                        {formatFromUsd(
                          p.revenueUsd,
                          data.displayCurrency,
                          exchangeRates.rates
                        )}{" "}
                        <span className="text-[10px] font-normal text-[var(--text-muted)]">
                          ({share}%)
                        </span>
                      </span>
                    </div>
                    <Progress value={share} />
                  </div>
                );
              })
            )}

            {financialSummary.salaryLogs.length > 0 ? (
              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Logged Salaries
                </span>
                <div className="space-y-1">
                  {financialSummary.salaryLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="min-w-0 truncate">
                        <span className="tabular-nums font-medium text-[var(--text-primary)]">
                          {formatMonthLabel(log.month)}
                        </span>
                        <span className="text-[var(--text-muted)]">
                          {" "}
                          · {log.company}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="tabular-nums font-medium text-[var(--accent)]">
                          {formatCurrency(
                            log.originalAmount,
                            log.originalCurrency
                          )}
                        </span>
                        <button
                          type="button"
                          aria-label={`Delete ${formatMonthLabel(log.month)} salary`}
                          onClick={() => {
                            const removed = deleteSalaryLog(log.id);
                            if (!removed) return;
                            toast("Salary log removed", {
                              action: {
                                label: "Undo",
                                onClick: () =>
                                  restoreSalaryLog(removed.item, removed.index),
                              },
                            });
                          }}
                          className="rounded-md p-0.5 text-[var(--text-muted)] hover:text-[var(--priority)] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
      ) : null}

      {/* Expense Log + Quick Links Vault */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Monthly Budget & Expense Log */}
        <Card className="min-w-0 lg:col-span-7">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Monthly Budget & Expense Log</CardTitle>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <span>Budget:</span>
                  <Input
                    type="number"
                    min={0}
                    step={displayZeroDec ? 1000 : 10}
                    value={displayedBudgetValue}
                    onChange={(e) => handleBudgetChange(Number(e.target.value))}
                    className="h-7 w-24 tabular-nums text-[11px]"
                  />
                </label>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={openExpenseDrawer}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Expense
                </Button>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Progress value={budgetUsagePct} className="flex-1" />
              <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                {budgetUsagePct}% used
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] max-h-72 overflow-y-auto">
              {data.expenses.length === 0 ? (
                <p className="p-4 text-center text-xs text-[var(--text-muted)]">
                  No expenses logged yet.
                </p>
              ) : (
                data.expenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{exp.title}</p>
                      <p className="tabular-nums text-[10px] text-[var(--text-muted)]">
                        {formatShortDate(exp.date)} · {exp.category}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <div className="text-right">
                        <span className="tabular-nums font-medium">
                          {formatFromUsd(
                            exp.amountUsd,
                            data.displayCurrency,
                            exchangeRates.rates
                          )}
                        </span>
                        {exp.originalCurrency &&
                        exp.originalAmount !== undefined &&
                        exp.originalCurrency !== data.displayCurrency ? (
                          <p className="tabular-nums text-[10px] text-[var(--text-muted)]">
                            {formatCurrency(
                              exp.originalAmount,
                              exp.originalCurrency
                            )}
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id)}
                        aria-label="Delete expense"
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--priority)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Links Vault */}
        <Card className="min-w-0 lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-[var(--accent)]" />
                Quick Links
              </CardTitle>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                One-tap links to your tools
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLinkModalOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </CardHeader>
          <CardContent>
            {data.quickLinks.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No links saved yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {data.quickLinks.map((lnk) => (
                  <div
                    key={lnk.id}
                    className="group relative flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] transition-colors hover:border-[var(--accent)]/50"
                  >
                    <a
                      href={lnk.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-w-0 flex-1 items-center justify-between gap-1.5 px-3 py-2.5 text-xs font-medium"
                    >
                      <div className="min-w-0">
                        <p className="truncate">{lnk.label}</p>
                        {lnk.group ? (
                          <p className="truncate text-[10px] text-[var(--text-muted)]">
                            {lnk.group}
                          </p>
                        ) : null}
                      </div>
                      <ExternalLink className="h-3 w-3 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent)]" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteLink(lnk.id)}
                      aria-label={`Remove ${lnk.label}`}
                      className="mr-1.5 rounded-lg p-1 text-[var(--text-muted)] opacity-100 hover:text-[var(--priority)] sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Expense Dialog / Mobile Vaul Drawer */}
      <Dialog open={expenseModalOpen} onOpenChange={setExpenseModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
            <DialogDescription>
              Log a tool or business cost.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddExpense} className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Expense Title
              </label>
              <Input
                autoFocus
                required
                placeholder="e.g. Coffee & Notion"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Date
                </label>
                <Input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Category
                </label>
                <Input
                  placeholder="Tools"
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Currency
                </label>
                <Select
                  aria-label="Expense currency"
                  value={expCurrency}
                  onChange={(e) =>
                    setExpCurrency(e.target.value as InputCurrency)
                  }
                >
                  {Array.from(
                    new Set([...data.activeCurrencies, expCurrency])
                  ).map((cur) => (
                    <option key={cur} value={cur}>
                      {formatCurrencyOptionLabel(cur)}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Amount ({expCurrency})
                </label>
                <Input
                  type="number"
                  step={isZeroDecimalCurrency(expCurrency) ? "1" : "0.01"}
                  min={isZeroDecimalCurrency(expCurrency) ? "1" : "0.01"}
                  required
                  placeholder={isZeroDecimalCurrency(expCurrency) ? "1000" : "20.00"}
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setExpenseModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Expense
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Quick Link Modal */}
      <Dialog open={linkModalOpen} onOpenChange={setLinkModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Quick Link</DialogTitle>
            <DialogDescription>Save a link for quick access.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddLink} className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Label
              </label>
              <Input
                autoFocus
                required
                placeholder="e.g. Stripe Dashboard"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                URL
              </label>
              <Input
                required
                placeholder="https://dashboard.stripe.com"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Group (optional)
              </label>
              <Input
                placeholder="e.g. Storefront, Career, Workspace"
                value={linkGroup}
                onChange={(e) => setLinkGroup(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLinkModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Shortcut
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
