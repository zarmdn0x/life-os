import { Suspense, lazy, useMemo, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { toast } from "sonner";
import { ChevronRight, Pencil, Trash2 } from "lucide-react";
import {
  InputCurrency,
  Project,
  ProjectStatus,
} from "@/types/life-os";
import { useLifeOS } from "@/context/LifeOSContext";
import { IOS_SPRING } from "@/lib/motion";
import {
  cn,
  formatShortDate,
  getTodayIso,
  offsetDaysIso,
} from "@/lib/utils";
import {
  convertToUsd,
  formatCurrencyOptionLabel,
  formatFromUsd,
  getSecondaryCurrency,
  isZeroDecimalCurrency,
} from "@/services/currency";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LowEnergyLockedButton } from "@/components/ui/low-energy-locked-button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
const ProjectDetailSheet = lazy(() =>
  import("@/components/projects/ProjectDetailSheet").then((mod) => ({
    default: mod.ProjectDetailSheet,
  }))
);

const CATEGORY_SUGGESTIONS: string[] = [
  "Digital Product",
  "Content Channel",
  "Freelance",
  "SaaS",
];
const PLATFORM_SUGGESTIONS: string[] = [
  "Gumroad",
  "Etsy",
  "Lemon Squeezy",
  "YouTube",
  "TikTok",
  "Upwork",
];
const PROJECT_STATUSES: ProjectStatus[] = ["Idea", "Build", "Test", "Live"];

function statusBadgeVariant(status: ProjectStatus) {
  switch (status) {
    case "Idea":
      return "outline" as const;
    case "Build":
      return "blue" as const;
    case "Test":
      return "amber" as const;
    case "Live":
      return "accent" as const;
  }
}

export function ProjectsTab() {
  const {
    data,
    exchangeRates,
    addProject,
    updateProject,
    deleteProject,
    restoreProject,
  } = useLifeOS();

  const [statusFilter, setStatusFilter] = useState<"All" | ProjectStatus>(
    "All"
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null
  );
  const [detailMounted, setDetailMounted] = useState(false);

  // Add/Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Digital Product");
  const [platform, setPlatform] = useState("Gumroad");
  const [priceInput, setPriceInput] = useState("19");
  const [priceCurrency, setPriceCurrency] = useState<InputCurrency>("USD");
  const [status, setStatus] = useState<ProjectStatus>("Build");
  const [startDate, setStartDate] = useState(getTodayIso());
  const [targetDate, setTargetDate] = useState(offsetDaysIso(14));
  const [liveDate, setLiveDate] = useState("");
  const [notes, setNotes] = useState("");

  const secondaryCurrency = useMemo(
    () => getSecondaryCurrency(data.displayCurrency, data.activeCurrencies),
    [data.displayCurrency, data.activeCurrencies]
  );

  const projectSalesMap = useMemo(() => {
    const map = new Map<string, { totalUsd: number; balanceUsd: number }>();
    for (const p of data.projects) {
      let totalUsd = 0;
      let balanceUsd = 0;
      for (const s of p.sales) {
        totalUsd += s.amountUsd;
        if (s.payoutStatus === "Platform Balance") {
          balanceUsd += s.amountUsd;
        }
      }
      map.set(p.id, { totalUsd, balanceUsd });
    }
    return map;
  }, [data.projects]);

  const filteredProjects = useMemo(() => {
    if (statusFilter === "All") {
      if (data.lowEnergyMode) {
        const activeOnly = data.projects.filter((p) => p.status !== "Idea");
        if (activeOnly.length > 0) return activeOnly;
      }
      return data.projects;
    }
    return data.projects.filter((p) => p.status === statusFilter);
  }, [data.lowEnergyMode, data.projects, statusFilter]);

  const selectedProject = useMemo(
    () => data.projects.find((p) => p.id === selectedProjectId) ?? null,
    [data.projects, selectedProjectId]
  );

  const openNew = () => {
    setEditing(null);
    setName("");
    setCategory("Digital Product");
    setPlatform("Gumroad");
    setPriceInput(
      isZeroDecimalCurrency(data.displayCurrency) ? "150000" : "19"
    );
    setPriceCurrency(data.displayCurrency);
    setStatus("Build");
    setStartDate(getTodayIso());
    setTargetDate(offsetDaysIso(14));
    setLiveDate("");
    setNotes("");
    setModalOpen(true);
  };

  const openEdit = (project: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditing(project);
    setName(project.name);
    setCategory(project.category);
    setPlatform(project.platform);
    setPriceCurrency(project.originalCurrency ?? "USD");
    setPriceInput(String(project.originalAmount ?? project.priceUsd));
    setStatus(project.status);
    setStartDate(project.startDate);
    setTargetDate(project.targetDate);
    setLiveDate(project.liveDate ?? "");
    setNotes(project.notes ?? "");
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const rawPrice = Math.max(0, Number(priceInput) || 0);
    const priceUsd = convertToUsd(rawPrice, priceCurrency, exchangeRates.rates);

    const payload = {
      name: name.trim(),
      category: category.trim() || "Digital Product",
      platform: platform.trim() || "Direct",
      priceUsd,
      originalCurrency: priceCurrency,
      originalAmount: rawPrice,
      status,
      startDate: startDate || getTodayIso(),
      targetDate: targetDate || offsetDaysIso(14),
      liveDate: liveDate.trim() || undefined,
      notes: notes.trim() || undefined,
    };
    if (editing) {
      updateProject(editing.id, payload);
    } else {
      addProject(payload);
    }
    setModalOpen(false);
  };

  const handleDeleteProject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const removed = deleteProject(id);
    if (!removed) return;
    if (selectedProjectId === id) {
      setSelectedProjectId(null);
    }
    toast("Project removed", {
      description: removed.item.name,
      action: {
        label: "Undo",
        onClick: () => restoreProject(removed.item, removed.index),
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Filter & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["All", ...PROJECT_STATUSES] as const).map((st) => {
            const count =
              st === "All"
                ? data.projects.length
                : data.projects.filter((p) => p.status === st).length;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "relative inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                  active
                    ? "border-transparent text-[var(--accent-ink)] font-semibold"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                )}
              >
                {active ? (
                  <m.span
                    layoutId="projects-status-filter"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[var(--accent)]"
                  />
                ) : null}
                <span className="relative z-10">{st}</span>
                <span className="relative z-10 tabular-nums opacity-80">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <LowEnergyLockedButton
          label="New Project"
          lockMessage="Focus on what's already open today."
          onClick={openNew}
        />
      </div>

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              No projects yet.
            </p>
            <LowEnergyLockedButton
              label="New Project"
              lockMessage="Focus on what's already open today."
              noticeAlign="center"
              onClick={openNew}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {filteredProjects.map((project) => {
              const totals = projectSalesMap.get(project.id) ?? {
                totalUsd: 0,
                balanceUsd: 0,
              };
              const { totalUsd, balanceUsd } = totals;

              return (
                <m.div
                  key={project.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  whileTap={{ scale: 0.985 }}
                  whileHover={{ y: -2 }}
                  transition={IOS_SPRING}
                >
                  <Card
                    onClick={() => {
                      setDetailMounted(true);
                      setSelectedProjectId(project.id);
                    }}
                    className="group h-full cursor-pointer transition-colors hover:border-[var(--accent)]/50"
                  >
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold group-hover:text-[var(--accent)] transition-colors">
                          {project.name}
                        </h3>
                        <Badge variant={statusBadgeVariant(project.status)}>
                          {project.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        {project.category} · {project.platform} ·{" "}
                        <span className="tabular-nums">
                          {project.priceUsd > 0
                            ? formatFromUsd(
                                project.priceUsd,
                                data.displayCurrency,
                                exchangeRates.rates
                              )
                            : "Variable"}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => openEdit(project, e)}
                        aria-label="Edit project"
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteProject(project.id, e)}
                        aria-label="Delete project"
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--priority-soft-bg)] hover:text-[var(--priority)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-[11px]">
                    <div>
                      <span className="text-[var(--text-muted)]">Start</span>
                      <p className="tabular-nums font-medium">
                        {formatShortDate(project.startDate)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Target</span>
                      <p className="tabular-nums font-medium">
                        {formatShortDate(project.targetDate)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Live</span>
                      <p className="tabular-nums font-medium">
                        {formatShortDate(project.liveDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-0.5 text-xs">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="tabular-nums font-semibold text-[var(--accent)]">
                        {formatFromUsd(
                          totalUsd,
                          data.displayCurrency,
                          exchangeRates.rates
                        )}
                      </span>
                      <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                        (
                        {formatFromUsd(
                          totalUsd,
                          secondaryCurrency,
                          exchangeRates.rates
                        )}
                        )
                      </span>
                      {balanceUsd > 0 ? (
                        <span className="text-[10px] text-[var(--warm)]">
                          {formatFromUsd(
                            balanceUsd,
                            data.displayCurrency,
                            exchangeRates.rates
                          )}{" "}
                          pending
                        </span>
                      ) : null}
                    </div>
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)]">
                      Timeline & Sales
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </CardContent>
              </Card>
                </m.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Slide-over Detail Drawer */}
      {detailMounted ? (
        <Suspense fallback={null}>
          <ProjectDetailSheet
            project={selectedProject}
            open={Boolean(selectedProject)}
            onOpenChange={(open) => {
              if (!open) setSelectedProjectId(null);
            }}
          />
        </Suspense>
      ) : null}

      {/* Add / Edit Project Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Project" : "New Project"}
            </DialogTitle>
            <DialogDescription>
              Track dates, pricing, and sales for this project.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Project Name
              </label>
              <Input
                autoFocus
                required
                placeholder="e.g. Minimalist SaaS UI Kit"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Category
                </label>
                <Input
                  required
                  placeholder="e.g. Digital Product, SaaS, Newsletter..."
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_SUGGESTIONS.map((item) => {
                    const active =
                      category.trim().toLowerCase() === item.toLowerCase();
                    return (
                      <m.button
                        key={item}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={IOS_SPRING}
                        onClick={() => setCategory(item)}
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                          active
                            ? "border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        {item}
                      </m.button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Platform
                </label>
                <Input
                  required
                  placeholder="e.g. Gumroad, Etsy, Substack..."
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                />
                <div className="flex flex-wrap gap-1.5">
                  {PLATFORM_SUGGESTIONS.map((item) => {
                    const active =
                      platform.trim().toLowerCase() === item.toLowerCase();
                    return (
                      <m.button
                        key={item}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={IOS_SPRING}
                        onClick={() => setPlatform(item)}
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                          active
                            ? "border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        {item}
                      </m.button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Price Currency
                </label>
                <Select
                  value={priceCurrency}
                  onChange={(e) =>
                    setPriceCurrency(e.target.value as InputCurrency)
                  }
                >
                  {Array.from(
                    new Set([...data.activeCurrencies, priceCurrency])
                  ).map((cur) => (
                    <option key={cur} value={cur}>
                      {formatCurrencyOptionLabel(cur)}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Price ({priceCurrency})
                </label>
                <Input
                  type="number"
                  min={0}
                  step={isZeroDecimalCurrency(priceCurrency) ? "1" : "0.01"}
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Status
                </label>
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                >
                  {PROJECT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Start Date
                </label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Target Date
                </label>
                <Input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Live Date
                </label>
                <Input
                  type="date"
                  value={liveDate}
                  onChange={(e) => setLiveDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Notes
              </label>
              <Textarea
                placeholder="Audience, goals, or helpful links..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                {editing ? "Save Changes" : "Create Project"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
