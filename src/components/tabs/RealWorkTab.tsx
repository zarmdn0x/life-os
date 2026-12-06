import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Archive,
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
  Trophy,
  Wallet,
} from "lucide-react";
import { useLifeOS } from "@/context/LifeOSContext";
import {
  DisplayCurrency,
  EmploymentStatus,
  JobOpportunity,
  JobStatus,
} from "@/types/life-os";
import {
  convertAnyToUsd,
  formatCurrency,
  formatFromUsd,
} from "@/services/currency";
import { COLLAPSE_SPRING, IOS_SPRING } from "@/lib/motion";
import { cn, formatMonthLabel, formatShortDate, getTodayIso } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Strict active pipeline stages — NO cold "Applied" stage
const JOB_STAGES: JobStatus[] = [
  "HR Reply / Screening",
  "Test / Assignment",
  "Interview",
  "Offer",
  "Closed",
];

function stageBadgeVariant(
  status: JobStatus
): "default" | "blue" | "amber" | "accent" | "outline" {
  switch (status) {
    case "HR Reply / Screening":
      return "blue";
    case "Test / Assignment":
      return "amber";
    case "Interview":
      return "default";
    case "Offer":
      return "accent";
    case "Closed":
      return "outline";
  }
}

export function RealWorkTab() {
  const {
    data,
    exchangeRates,
    setEmploymentStatus,
    setActiveTab,
    addJob,
    updateJob,
    deleteJob,
    restoreJob,
    updateCareerRole,
    addWorkDeliverable,
    toggleWorkDeliverable,
    deleteWorkDeliverable,
    restoreWorkDeliverable,
    addCareerWin,
    deleteCareerWin,
    restoreCareerWin,
    logMonthlySalary,
    deleteSalaryLog,
    restoreSalaryLog,
  } = useLifeOS();

  // Warm Recruitment Pipeline state
  const [filterStage, setFilterStage] = useState<"All" | JobStatus>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JobOpportunity | null>(null);

  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState<JobStatus>("HR Reply / Screening");
  const [nextDate, setNextDate] = useState("");
  const [prepNotes, setPrepNotes] = useState("");
  const [link, setLink] = useState("");

  // Employed Mode: Active Role modal state
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleCompany, setRoleCompany] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [roleStartDate, setRoleStartDate] = useState("");
  const [roleSalaryAmount, setRoleSalaryAmount] = useState("");
  const [roleSalaryCurrency, setRoleSalaryCurrency] =
    useState<DisplayCurrency>("IDR");

  // Employed Mode: Deliverables, Wins & Archived Interviews
  const [deliverableDraft, setDeliverableDraft] = useState("");
  const [deliverableDue, setDeliverableDue] = useState("");
  const [winDraft, setWinDraft] = useState("");
  const [archivedOpen, setArchivedOpen] = useState(false);

  const activePipeline = useMemo(
    () => data.jobs.filter((j) => j.status !== "Closed"),
    [data.jobs]
  );

  const filteredJobs = useMemo(() => {
    if (data.lowEnergyMode && (filterStage === "All" || filterStage === "Closed")) {
      return activePipeline;
    }
    if (filterStage === "All") {
      return data.jobs;
    }
    return data.jobs.filter((j) => j.status === filterStage);
  }, [activePipeline, data.jobs, data.lowEnergyMode, filterStage]);

  const career = data.career ?? {
    company: "",
    title: "",
    startDate: "",
    monthlySalaryAmount: 0,
    salaryCurrency: "IDR" as DisplayCurrency,
  };
  const deliverables = data.workDeliverables ?? [];
  const careerWins = data.careerWins ?? [];
  const salaryLogs = data.salaryLogs ?? [];

  const completedDeliverables = deliverables.filter((d) => d.completed).length;
  const deliverablesPct =
    deliverables.length > 0
      ? Math.round((completedDeliverables / deliverables.length) * 100)
      : 0;

  const currentMonthKey = getTodayIso().slice(0, 7);
  const currentMonthLabel = formatMonthLabel(currentMonthKey);
  const loggedThisMonth = salaryLogs.some((s) => s.month === currentMonthKey);

  const salaryUsd =
    career.monthlySalaryAmount > 0
      ? convertAnyToUsd(
          career.monthlySalaryAmount,
          career.salaryCurrency,
          exchangeRates.rates
        )
      : 0;

  const openNewOpportunity = () => {
    setEditing(null);
    setCompany("");
    setRole("");
    setStatus("HR Reply / Screening");
    setNextDate("");
    setPrepNotes("");
    setLink("");
    setModalOpen(true);
  };

  const openEditOpportunity = (job: JobOpportunity) => {
    setEditing(job);
    setCompany(job.company);
    setRole(job.role);
    setStatus(job.status);
    setNextDate(job.nextDate ?? "");
    setPrepNotes(job.prepNotes);
    setLink(job.link ?? "");
    setModalOpen(true);
  };

  const handleSaveOpportunity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    const payload = {
      company: company.trim(),
      role: role.trim(),
      status,
      nextDate: nextDate.trim() || undefined,
      prepNotes: prepNotes.trim(),
      link: link.trim() || undefined,
    };

    if (editing) {
      updateJob(editing.id, payload);
    } else {
      addJob(payload);
    }
    setModalOpen(false);
  };

  const handleDeleteJob = (id: string) => {
    const removed = deleteJob(id);
    if (!removed) return;
    toast("Opportunity removed", {
      description: `${removed.item.company}, ${removed.item.role}`,
      action: {
        label: "Undo",
        onClick: () => restoreJob(removed.item, removed.index),
      },
    });
  };

  const openEditRoleModal = () => {
    setRoleCompany(career.company);
    setRoleTitle(career.title);
    setRoleStartDate(career.startDate);
    setRoleSalaryAmount(
      career.monthlySalaryAmount > 0 ? String(career.monthlySalaryAmount) : ""
    );
    setRoleSalaryCurrency(career.salaryCurrency);
    setRoleModalOpen(true);
  };

  const handleSaveRole = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSalary = Number(roleSalaryAmount);
    updateCareerRole({
      company: roleCompany.trim(),
      title: roleTitle.trim(),
      startDate: roleStartDate.trim(),
      monthlySalaryAmount:
        Number.isFinite(parsedSalary) && parsedSalary > 0 ? parsedSalary : 0,
      salaryCurrency: roleSalaryCurrency,
    });
    setRoleModalOpen(false);
  };

  const handleLogSalary = () => {
    const res = logMonthlySalary(currentMonthKey);
    if (!res.ok) {
      if (res.reason === "invalid-amount") {
        toast.error("Set a monthly salary first");
        openEditRoleModal();
      } else {
        toast(`Already logged for ${currentMonthLabel}`);
      }
      return;
    }
    toast.success(`Logged ${currentMonthLabel} salary to Finance`, {
      description: `${res.log?.company} · ${formatCurrency(
        res.log?.originalAmount ?? 0,
        res.log?.originalCurrency ?? "USD"
      )}`,
      action: {
        label: "View in Finance",
        onClick: () => setActiveTab("finance"),
      },
    });
  };

  const handleDeleteSalaryLog = (id: string) => {
    const removed = deleteSalaryLog(id);
    if (!removed) return;
    toast("Salary log removed", {
      description: `${formatMonthLabel(removed.item.month)} · ${removed.item.company}`,
      action: {
        label: "Undo",
        onClick: () => restoreSalaryLog(removed.item, removed.index),
      },
    });
  };

  const handleAddDeliverable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliverableDraft.trim()) return;
    addWorkDeliverable({
      title: deliverableDraft.trim(),
      dueDate: deliverableDue.trim() || undefined,
    });
    setDeliverableDraft("");
    setDeliverableDue("");
  };

  const handleToggleDeliverable = (id: string) => {
    toggleWorkDeliverable(id);
  };

  const handleDeleteDeliverable = (id: string) => {
    const removed = deleteWorkDeliverable(id);
    if (!removed) return;
    toast("Deliverable removed", {
      description: removed.item.title,
      action: {
        label: "Undo",
        onClick: () => restoreWorkDeliverable(removed.item, removed.index),
      },
    });
  };

  const handleAddCareerWin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!winDraft.trim()) return;
    addCareerWin(winDraft.trim());
    setWinDraft("");
  };

  const handleDeleteCareerWin = (id: string) => {
    const removed = deleteCareerWin(id);
    if (!removed) return;
    toast("Win entry removed", {
      action: {
        label: "Undo",
        onClick: () => restoreCareerWin(removed.item, removed.index),
      },
    });
  };

  const statuses: EmploymentStatus[] = ["Actively Interviewing", "Employed"];
  const isEmployed = data.employmentStatus === "Employed";

  return (
    <div className="space-y-4">
      {/* Streamlined Career Status Header Card */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
              {statuses.map((st) => {
                const active = data.employmentStatus === st;
                const shortStatusLabel =
                  st === "Actively Interviewing" ? "Interviewing" : "Employed";
                return (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setEmploymentStatus(st)}
                    className={cn(
                      "relative rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                      active
                        ? "text-[var(--text-primary)] font-semibold"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId="employment-status-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-lg bg-[var(--bg-surface)] shadow-xs"
                      />
                    ) : null}
                    <span className="relative z-10">{shortStatusLabel}</span>
                  </button>
                );
              })}
            </div>

            {isEmployed ? (
              <Badge variant="accent">
                {career.company
                  ? `${career.company}${career.title ? ` · ${career.title}` : ""}`
                  : "Set active role"}
              </Badge>
            ) : (
              <Badge variant="accent" className="tabular-nums">
                {activePipeline.length} active
              </Badge>
            )}
          </div>

          {isEmployed ? (
            <Button variant="outline" size="sm" onClick={openEditRoleModal}>
              <Pencil className="h-3.5 w-3.5" />
              Edit Role
            </Button>
          ) : (
            <Button variant="primary" size="sm" onClick={openNewOpportunity}>
              <Plus className="h-3.5 w-3.5" />
              Add Opportunity
            </Button>
          )}
        </CardContent>
      </Card>

      <AnimatePresence mode="wait">
        {isEmployed ? (
          <motion.div
            key="employed-workspace"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="space-y-4"
          >
            {/* 1. Active Role Card */}
            <Card>
              <CardContent className="space-y-4 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)]">
                      <Building2 className="h-4 w-4 text-[var(--accent)]" />
                    </span>
                    <div>
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">
                        Active Role
                      </p>
                      <h2 className="text-base font-semibold tracking-[-0.015em]">
                        {career.title || "Set your current role"}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
                        {career.company || "Add your company, start date, and salary."}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {loggedThisMonth ? (
                      <>
                        <Badge variant="accent" className="gap-1 py-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Logged for {currentMonthLabel}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setActiveTab("finance")}
                        >
                          View in Finance
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    ) : career.monthlySalaryAmount > 0 ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleLogSalary}
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        Log {currentMonthLabel} Salary to Finance
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={openEditRoleModal}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Configure Salary
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      Company
                    </span>
                    <p className="mt-0.5 truncate text-sm font-semibold tracking-[-0.015em]">
                      {career.company || "Not set"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      Start Date
                    </span>
                    <p className="mt-0.5 tabular-nums text-sm font-semibold tracking-[-0.015em]">
                      {career.startDate ? formatShortDate(career.startDate) : "Not set"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      Monthly Salary
                    </span>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                      <span className="tabular-nums text-sm font-semibold tracking-[-0.015em] text-[var(--accent)]">
                        {career.monthlySalaryAmount > 0
                          ? formatCurrency(
                              career.monthlySalaryAmount,
                              career.salaryCurrency
                            )
                          : "Not set"}
                      </span>
                      {career.monthlySalaryAmount > 0 &&
                      career.salaryCurrency !== data.displayCurrency ? (
                        <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                          ≈{" "}
                          {formatFromUsd(
                            salaryUsd,
                            data.displayCurrency,
                            exchangeRates.rates
                          )}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {salaryLogs.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                    <span className="mr-1 text-[11px] font-medium text-[var(--text-muted)]">
                      Logged to Finance:
                    </span>
                    {salaryLogs.map((log) => (
                      <span
                        key={log.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-0.5 tabular-nums text-[11px] text-[var(--text-secondary)]"
                      >
                        <span className="font-medium text-[var(--text-primary)]">
                          {formatMonthLabel(log.month)}
                        </span>
                        <span>·</span>
                        <span>
                          {formatCurrency(
                            log.originalAmount,
                            log.originalCurrency
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSalaryLog(log.id)}
                          aria-label={`Remove ${formatMonthLabel(log.month)} salary log`}
                          className="ml-0.5 rounded-full p-0.5 text-[var(--text-muted)] hover:text-[var(--priority)] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>

            {/* 2. Work Deliverables Checklist & Career Wins / Brag Log */}
            <div className="grid gap-4 lg:grid-cols-12">
              {/* Work Deliverables Checklist */}
              <Card className="min-w-0 lg:col-span-7">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ListChecks className="h-4 w-4 text-[var(--accent)]" />
                      <h3 className="text-sm font-semibold tracking-[-0.015em]">
                        Work Deliverables
                      </h3>
                    </div>
                    <Badge variant="outline" className="tabular-nums">
                      {completedDeliverables}/{deliverables.length} done
                    </Badge>
                  </div>

                  <Progress value={deliverablesPct} className="h-1.5" />

                  <form
                    onSubmit={handleAddDeliverable}
                    className="flex flex-col gap-2 sm:flex-row"
                  >
                    <Input
                      placeholder="Add day-job deliverable..."
                      value={deliverableDraft}
                      onChange={(e) => setDeliverableDraft(e.target.value)}
                      className="flex-1"
                    />
                    <div className="flex gap-1.5">
                      <Input
                        type="date"
                        aria-label="Optional deliverable due date"
                        value={deliverableDue}
                        onChange={(e) => setDeliverableDue(e.target.value)}
                        className="w-full sm:w-36"
                      />
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        className="h-9 shrink-0 px-3.5"
                        disabled={!deliverableDraft.trim()}
                      >
                        Add
                      </Button>
                    </div>
                  </form>

                  {deliverables.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs leading-relaxed text-[var(--text-muted)]">
                      No deliverables yet.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <AnimatePresence initial={false}>
                        {deliverables.map((item) => (
                          <motion.div
                            key={item.id}
                            layout
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.97 }}
                            transition={IOS_SPRING}
                            className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 transition-colors hover:bg-[var(--bg-surface)]"
                          >
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.98 }}
                              transition={IOS_SPRING}
                              onClick={() => handleToggleDeliverable(item.id)}
                              aria-pressed={item.completed}
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                            >
                              <motion.span
                                whileTap={{ scale: 0.9 }}
                                transition={IOS_SPRING}
                                className={cn(
                                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors",
                                  item.completed
                                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)]/60"
                                )}
                              >
                                {item.completed ? (
                                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                                ) : null}
                              </motion.span>
                              <div className="min-w-0 flex-1">
                                <p
                                  className={cn(
                                    "truncate text-xs font-medium leading-relaxed",
                                    item.completed &&
                                      "line-through text-[var(--text-muted)]"
                                  )}
                                >
                                  {item.title}
                                </p>
                                {item.dueDate ? (
                                  <span className="tabular-nums text-[10px] text-[var(--text-muted)]">
                                    Due {formatShortDate(item.dueDate)}
                                  </span>
                                ) : null}
                              </div>
                            </motion.button>

                            <button
                              type="button"
                              onClick={() => handleDeleteDeliverable(item.id)}
                              aria-label={`Delete deliverable ${item.title}`}
                              className="shrink-0 rounded-lg p-1 text-[var(--text-muted)] opacity-100 transition-opacity hover:bg-[var(--priority-soft-bg)] hover:text-[var(--priority)] sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Career Wins / Brag Log */}
              <Card className="min-w-0 lg:col-span-5">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Trophy className="h-4 w-4 text-[var(--warm)]" />
                      <div>
                        <h3 className="text-sm font-semibold tracking-[-0.015em]">
                          Career Wins
                        </h3>
                        <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                          Short wins for reviews and promotions
                        </p>
                      </div>
                    </div>
                    <Badge variant="amber" className="tabular-nums">
                      {careerWins.length}
                    </Badge>
                  </div>

                  <form onSubmit={handleAddCareerWin} className="flex gap-1.5">
                    <Input
                      placeholder="Log a win or milestone..."
                      value={winDraft}
                      onChange={(e) => setWinDraft(e.target.value)}
                    />
                    <Button
                      type="submit"
                      variant="outline"
                      size="sm"
                      className="h-9 shrink-0"
                      disabled={!winDraft.trim()}
                    >
                      Save
                    </Button>
                  </form>

                  {careerWins.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs leading-relaxed text-[var(--text-muted)]">
                      No wins logged yet.
                    </div>
                  ) : (
                    <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                      <AnimatePresence initial={false}>
                        {careerWins.map((win) => (
                          <motion.div
                            key={win.id}
                            layout
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.97 }}
                            transition={IOS_SPRING}
                            className="group flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 transition-colors hover:bg-[var(--bg-surface)]"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <span className="tabular-nums text-[10px] font-medium text-[var(--text-muted)]">
                                {formatShortDate(win.date)}
                              </span>
                              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                                {win.text}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleDeleteCareerWin(win.id)}
                              aria-label="Delete career win"
                              className="mt-0.5 shrink-0 rounded-lg p-1 text-[var(--text-muted)] opacity-100 transition-opacity hover:bg-[var(--priority-soft-bg)] hover:text-[var(--priority)] sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* 3. Collapsible Archived Interviews */}
            <Card>
              <button
                type="button"
                onClick={() => setArchivedOpen((o) => !o)}
                aria-expanded={archivedOpen}
                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Archive className="h-4 w-4 text-[var(--text-muted)]" />
                  <span className="text-sm font-semibold tracking-[-0.015em]">
                    Archived Interviews
                  </span>
                  <Badge variant="outline" className="tabular-nums">
                    {data.jobs.length}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                  <span className="hidden sm:inline">
                    {archivedOpen ? "Hide past pipeline" : "Show past pipeline"}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      archivedOpen && "rotate-180"
                    )}
                  />
                </div>
              </button>

              <AnimatePresence initial={false}>
                {archivedOpen ? (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={COLLAPSE_SPRING}
                    className="overflow-hidden"
                  >
                    <div className="space-y-3 border-t border-[var(--border-subtle)] p-4">
                      {data.jobs.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                          No archived interviews.
                        </p>
                      ) : (
                        <div className="grid gap-3 md:grid-cols-2">
                          {data.jobs.map((job) => (
                            <JobOpportunityCard
                              key={job.id}
                              job={job}
                              onEdit={openEditOpportunity}
                              onDelete={handleDeleteJob}
                              onStageChange={(nextStatus) => {
                                updateJob(job.id, { status: nextStatus });
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key="interviewing-pipeline"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="space-y-4"
          >
            {/* Single-Row Concise Stage Filter Strip */}
            <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(data.lowEnergyMode
                ? (["All", ...JOB_STAGES.filter((s) => s !== "Closed")] as const)
                : (["All", ...JOB_STAGES] as const)
              ).map((st) => {
                const count =
                  st === "All"
                    ? data.lowEnergyMode
                      ? activePipeline.length
                      : data.jobs.length
                    : data.jobs.filter((j) => j.status === st).length;
                const active =
                  data.lowEnergyMode && filterStage === "Closed"
                    ? st === "All"
                    : filterStage === st;
                const shortStageLabel: Record<"All" | JobStatus, string> = {
                  All: "All",
                  "HR Reply / Screening": "Screening",
                  "Test / Assignment": "Test",
                  Interview: "Interview",
                  Offer: "Offer",
                  Closed: "Closed",
                };
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFilterStage(st)}
                    className={cn(
                      "relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                      active
                        ? "border-transparent text-[var(--accent-ink)] font-semibold"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId="real-work-stage-filter"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-[var(--accent)]"
                      />
                    ) : null}
                    <span className="relative z-10">{shortStageLabel[st]}</span>
                    <span className="relative z-10 tabular-nums opacity-80">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Warm Pipeline List */}
            {filteredJobs.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
                  <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                    No active conversations yet.
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={openNewOpportunity}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Opportunity
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredJobs.map((job) => (
                  <JobOpportunityCard
                    key={job.id}
                    job={job}
                    onEdit={openEditOpportunity}
                    onDelete={handleDeleteJob}
                    onStageChange={(nextStatus) => {
                      updateJob(job.id, { status: nextStatus });
                    }}
                  />
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Active Role Modal (Employed Mode) */}
      <Dialog open={roleModalOpen} onOpenChange={setRoleModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Active Role Details</DialogTitle>
            <DialogDescription>
              Update your current role and monthly salary.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveRole} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Company
                </label>
                <Input
                  autoFocus
                  required
                  placeholder="e.g. Northwind Labs"
                  value={roleCompany}
                  onChange={(e) => setRoleCompany(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Job Title
                </label>
                <Input
                  required
                  placeholder="e.g. Frontend Engineer"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Start Date
                </label>
                <Input
                  type="date"
                  value={roleStartDate}
                  onChange={(e) => setRoleStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Monthly Salary
                </label>
                <Input
                  type="number"
                  min={0}
                  step="any"
                  placeholder="18000000"
                  value={roleSalaryAmount}
                  onChange={(e) => setRoleSalaryAmount(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Currency
                </label>
                <Select
                  value={roleSalaryCurrency}
                  onChange={(e) =>
                    setRoleSalaryCurrency(e.target.value as DisplayCurrency)
                  }
                >
                  {Array.from(
                    new Set([
                      roleSalaryCurrency,
                      ...data.activeCurrencies,
                    ])
                  ).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRoleModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Role
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Opportunity Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Conversation" : "Add Warm Opportunity"}
            </DialogTitle>
            <DialogDescription>
              Track interviews, tests, and offers.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveOpportunity} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Company
                </label>
                <Input
                  autoFocus
                  required
                  placeholder="e.g. Linear"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Role
                </label>
                <Input
                  required
                  placeholder="e.g. Frontend Engineer"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Stage
                </label>
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as JobStatus)}
                >
                  {JOB_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Next Interview / Test Date
                </label>
                <Input
                  type="date"
                  value={nextDate}
                  onChange={(e) => setNextDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Link (Role brief, calendar, or repo)
              </label>
              <Input
                type="url"
                placeholder="https://..."
                value={link}
                onChange={(e) => setLink(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Prep Notes
              </label>
              <Textarea
                placeholder="Key topics, interviewers, or questions to ask..."
                value={prepNotes}
                onChange={(e) => setPrepNotes(e.target.value)}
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
                {editing ? "Save Changes" : "Add Opportunity"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function JobOpportunityCard({
  job,
  onEdit,
  onDelete,
  onStageChange,
}: {
  job: JobOpportunity;
  onEdit: (job: JobOpportunity) => void;
  onDelete: (id: string) => void;
  onStageChange: (nextStatus: JobStatus) => void;
}) {
  return (
    <Card className="flex flex-col justify-between">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-semibold tracking-[-0.015em]">
                {job.company}
              </h3>
              <Badge variant={stageBadgeVariant(job.status)}>{job.status}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">{job.role}</p>
          </div>

          <div className="flex items-center gap-1">
            {job.link ? (
              <a
                href={job.link}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open link for ${job.company}`}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => onEdit(job)}
              aria-label="Edit opportunity"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(job.id)}
              aria-label="Delete opportunity"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--priority-soft-bg)] hover:text-[var(--priority)] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {job.prepNotes ? (
          <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            {job.prepNotes}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Calendar className="h-3.5 w-3.5" />
            <span>
              Next:{" "}
              <span className="tabular-nums font-medium text-[var(--text-primary)]">
                {job.nextDate ? formatShortDate(job.nextDate) : "TBD"}
              </span>
            </span>
          </div>

          <div className="w-44">
            <Select
              aria-label={`Change stage for ${job.company}`}
              value={job.status}
              onChange={(e) => onStageChange(e.target.value as JobStatus)}
              className="h-8 text-[11px]"
            >
              {JOB_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
