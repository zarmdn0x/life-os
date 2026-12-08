import { useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Check,
  FlaskConical,
  Rocket,
  Trash2,
} from "lucide-react";
import { useLifeOS } from "@/context/LifeOSContext";
import { VibeStage } from "@/types/life-os";
import { IOS_SPRING } from "@/lib/motion";
import { cn, formatShortDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LowEnergyLockedButton } from "@/components/ui/low-energy-locked-button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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

const VIBE_STAGES: VibeStage[] = [
  "Concept",
  "Prototype",
  "Playable",
  "Launch",
  "Monetize",
];

const VIBE_TYPE_SUGGESTIONS: string[] = [
  "Web App",
  "Side Project",
  "AI Tool",
  "Design Kit",
  "Mobile App",
];

export function VibeLabTab() {
  const {
    data,
    addVibeExperiment,
    updateVibeExperiment,
    deleteVibeExperiment,
    restoreVibeExperiment,
    addVibeMilestone,
    toggleVibeMilestone,
    deleteVibeMilestone,
    restoreVibeMilestone,
    addVibeDevlog,
    deleteVibeDevlog,
    restoreVibeDevlog,
    promoteVibeToProject,
    setActiveTab,
  } = useLifeOS();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("Web App");
  const [stage, setStage] = useState<VibeStage>("Concept");
  const [summary, setSummary] = useState("");

  // Per-card drafts
  const [milestoneDrafts, setMilestoneDrafts] = useState<
    Record<string, string>
  >({});
  const [logDrafts, setLogDrafts] = useState<Record<string, string>>({});

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addVibeExperiment({
      name: name.trim(),
      type: type.trim() || "Web App",
      stage,
      summary: summary.trim() || "Side build with no deadline.",
    });
    setName("");
    setSummary("");
    setModalOpen(false);
  };

  const handleDeleteExperiment = (id: string) => {
    const removed = deleteVibeExperiment(id);
    if (!removed) return;
    toast("Experiment removed", {
      description: removed.item.name,
      action: {
        label: "Undo",
        onClick: () => restoreVibeExperiment(removed.item, removed.index),
      },
    });
  };

  const handleAddMilestone = (expId: string, e: React.FormEvent) => {
    e.preventDefault();
    const title = milestoneDrafts[expId] ?? "";
    if (!title.trim()) return;
    addVibeMilestone(expId, title);
    setMilestoneDrafts((prev) => ({ ...prev, [expId]: "" }));
  };

  const handleToggleMilestone = (expId: string, milestoneId: string) => {
    toggleVibeMilestone(expId, milestoneId);
  };

  const handleDeleteMilestone = (expId: string, milestoneId: string) => {
    const removed = deleteVibeMilestone(expId, milestoneId);
    if (!removed) return;
    toast("Milestone removed", {
      description: removed.item.title,
      action: {
        label: "Undo",
        onClick: () => restoreVibeMilestone(expId, removed.item, removed.index),
      },
    });
  };

  const handleAddLog = (expId: string, e: React.FormEvent) => {
    e.preventDefault();
    const note = logDrafts[expId] ?? "";
    if (!note.trim()) return;
    addVibeDevlog(expId, note);
    setLogDrafts((prev) => ({ ...prev, [expId]: "" }));
  };

  const handleDeleteLog = (expId: string, logId: string) => {
    const removed = deleteVibeDevlog(expId, logId);
    if (!removed) return;
    toast("Session note removed", {
      action: {
        label: "Undo",
        onClick: () => restoreVibeDevlog(expId, removed.item, removed.index),
      },
    });
  };

  const handlePromote = (expId: string) => {
    const promoted = promoteVibeToProject(expId);
    if (!promoted) return;
    toast.success(`Promoted "${promoted.name}"`, {
      description: "Moved into your Projects list.",
      action: {
        label: "View in Projects",
        onClick: () => setActiveTab("projects"),
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="liquid-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2.5">
          <FlaskConical className="h-4 w-4 text-[var(--accent)]" />
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            No deadlines. Tinker on ideas and move favorites to{" "}
            <span className="font-medium text-[var(--text-primary)]">
              Projects
            </span>
            .
          </p>
        </div>
        <LowEnergyLockedButton
          label="New Experiment"
          lockMessage="Save new ideas in Brain Dump for now."
          onClick={() => setModalOpen(true)}
        />
      </div>

      {/* Experiment Cards */}
      {data.vibeLab.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              No experiments yet.
            </p>
            <LowEnergyLockedButton
              label="New Experiment"
              lockMessage="Save new ideas in Brain Dump for now."
              noticeAlign="center"
              onClick={() => setModalOpen(true)}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.vibeLab.map((exp) => {
            const milestones = exp.milestones ?? [];
            const completedMilestones = milestones.filter(
              (m) => m.completed
            ).length;
            const stageIdx = Math.max(0, VIBE_STAGES.indexOf(exp.stage));
            const progressPct =
              milestones.length > 0
                ? Math.round((completedMilestones / milestones.length) * 100)
                : Math.round(((stageIdx + 1) / VIBE_STAGES.length) * 100);
            const stageFillPct = (stageIdx / (VIBE_STAGES.length - 1)) * 100;

            return (
              <Card key={exp.id} className="flex flex-col justify-between">
                <CardContent className="space-y-4 p-4">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold">{exp.name}</h3>
                        <Badge variant="outline">{exp.type}</Badge>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                        {exp.summary}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Badge
                        variant="accent"
                        className="tabular-nums shrink-0"
                        aria-label={`Progress ${progressPct}%`}
                      >
                        {progressPct}%
                      </Badge>
                      <button
                        type="button"
                        onClick={() => handleDeleteExperiment(exp.id)}
                        aria-label="Delete experiment"
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--priority-soft-bg)] hover:text-[var(--priority)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Connected Horizontal Stage Stepper */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[var(--text-muted)]">
                        Stage
                      </span>
                      <span className="text-[11px] font-medium text-[var(--accent-soft-text)]">
                        {exp.stage}
                      </span>
                    </div>

                    <div className="relative">
                      {/* Background & Filled Track */}
                      <div className="pointer-events-none absolute left-[10%] right-[10%] top-3 h-[2px] -translate-y-1/2 rounded-full bg-[var(--border-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
                          style={{ width: `${stageFillPct}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-5">
                        {VIBE_STAGES.map((st, idx) => {
                          const isPassed = idx < stageIdx;
                          const isActive = idx === stageIdx;

                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                updateVibeExperiment(exp.id, { stage: st })
                              }
                              aria-label={`Stage ${st}`}
                              aria-pressed={isActive}
                              className="group relative z-10 flex flex-col items-center gap-1.5 px-0.5 text-center cursor-pointer focus:outline-none"
                            >
                              <span
                                className={cn(
                                  "flex h-6 w-6 items-center justify-center rounded-full border transition-colors",
                                  isPassed
                                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                                    : isActive
                                      ? "border-2 border-[var(--accent)] bg-[var(--bg-surface)] ring-4 ring-[var(--accent)]/15"
                                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] group-hover:border-[var(--text-muted)]"
                                )}
                              >
                                {isPassed ? (
                                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                                ) : isActive ? (
                                  <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                                ) : (
                                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-subtle)] group-hover:bg-[var(--text-muted)]" />
                                )}
                              </span>

                              <span
                                className={cn(
                                  "whitespace-nowrap text-[10px] leading-tight transition-colors sm:text-[11px]",
                                  isActive
                                    ? "font-semibold text-[var(--accent)]"
                                    : isPassed
                                      ? "font-medium text-[var(--text-secondary)]"
                                      : "font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                                )}
                              >
                                {st}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Milestones Checklist */}
                  <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[var(--text-muted)]">
                        Milestones
                      </span>
                      <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                        {milestones.length > 0
                          ? `${completedMilestones}/${milestones.length} done`
                          : "Stage progress"}
                      </span>
                    </div>

                    <Progress value={progressPct} className="h-1.5" />

                    {milestones.length > 0 ? (
                      <div className="space-y-1">
                        <AnimatePresence initial={false}>
                          {milestones.map((milestone) => (
                            <m.div
                              key={milestone.id}
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={IOS_SPRING}
                              className="group flex items-center justify-between gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-[var(--bg-surface)]"
                            >
                              <m.button
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                transition={IOS_SPRING}
                                onClick={() =>
                                  handleToggleMilestone(exp.id, milestone.id)
                                }
                                aria-pressed={milestone.completed}
                                className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                              >
                                <m.span
                                  whileTap={{ scale: 0.9 }}
                                  transition={IOS_SPRING}
                                  className={cn(
                                    "flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors",
                                    milestone.completed
                                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)]/60"
                                  )}
                                >
                                  {milestone.completed ? (
                                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                                  ) : null}
                                </m.span>
                                <span
                                  className={cn(
                                    "truncate text-xs leading-relaxed",
                                    milestone.completed
                                      ? "line-through text-[var(--text-muted)]"
                                      : "text-[var(--text-primary)]"
                                  )}
                                >
                                  {milestone.title}
                                </span>
                              </m.button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteMilestone(exp.id, milestone.id)
                                }
                                aria-label={`Delete milestone ${milestone.title}`}
                                className="shrink-0 rounded-md p-1 text-[var(--text-muted)] opacity-100 transition-opacity hover:bg-[var(--priority-soft-bg)] hover:text-[var(--priority)] sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </m.div>
                          ))}
                        </AnimatePresence>
                      </div>
                    ) : (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        No milestones yet. Using stage progress ({progressPct}
                        %).
                      </p>
                    )}

                    <form
                      onSubmit={(e) => handleAddMilestone(exp.id, e)}
                      className="flex gap-1.5 pt-0.5"
                    >
                      <Input
                        placeholder="Add a milestone..."
                        value={milestoneDrafts[exp.id] ?? ""}
                        onChange={(e) =>
                          setMilestoneDrafts((prev) => ({
                            ...prev,
                            [exp.id]: e.target.value,
                          }))
                        }
                        className="h-8 text-[11px]"
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        size="sm"
                        className="h-8 shrink-0"
                        disabled={!(milestoneDrafts[exp.id] ?? "").trim()}
                      >
                        Add
                      </Button>
                    </form>
                  </div>

                  {/* Mini Devlog / Session Notes (kept open for quick notes in Low-Energy Mode) */}
                  <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      Session Notes
                    </span>
                    <form
                      onSubmit={(e) => handleAddLog(exp.id, e)}
                      className="flex gap-1.5"
                    >
                      <Input
                        placeholder={`Log note (${exp.stage})...`}
                        value={logDrafts[exp.id] ?? ""}
                        onChange={(e) =>
                          setLogDrafts((prev) => ({
                            ...prev,
                            [exp.id]: e.target.value,
                          }))
                        }
                        className="h-8 text-[11px]"
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        size="sm"
                        className="h-8 shrink-0"
                        disabled={!(logDrafts[exp.id] ?? "").trim()}
                      >
                        Save
                      </Button>
                    </form>

                    <div className="max-h-32 space-y-1.5 overflow-y-auto pr-1">
                      {exp.devlog.length === 0 ? (
                        <p className="py-1 text-[11px] text-[var(--text-muted)]">
                          No session notes yet.
                        </p>
                      ) : (
                        exp.devlog.map((entry) => (
                          <div
                            key={entry.id}
                            className="group flex items-start justify-between gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-[var(--bg-surface)]"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                                <span className="tabular-nums">
                                  {formatShortDate(entry.date)}
                                </span>
                                {entry.stage ? (
                                  <>
                                    <span>·</span>
                                    <span className="font-medium text-[var(--accent-soft-text)]">
                                      {entry.stage}
                                    </span>
                                  </>
                                ) : null}
                              </div>
                              <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                                {entry.note}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleDeleteLog(exp.id, entry.id)}
                              aria-label="Delete session note"
                              className="mt-0.5 shrink-0 rounded-md p-1 text-[var(--text-muted)] opacity-100 transition-opacity hover:bg-[var(--priority-soft-bg)] hover:text-[var(--priority)] sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Promote to Projects Action */}
                  <div className="flex items-center justify-between pt-1">
                    {exp.promotedProjectId ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveTab("projects")}
                        className="w-full justify-between"
                      >
                        <span>Graduated to Projects</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" />
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handlePromote(exp.id)}
                        className="w-full"
                      >
                        <Rocket className="h-3.5 w-3.5" />
                        Promote to Projects
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* New Experiment Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Experiment</DialogTitle>
            <DialogDescription>
              Start a new side idea in Lab.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Experiment Name
              </label>
              <Input
                autoFocus
                required
                placeholder="e.g. Micro Synth Sequencer"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Type
                </label>
                <Input
                  required
                  placeholder="e.g. Web Game, AI Tool, Chrome Extension..."
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {VIBE_TYPE_SUGGESTIONS.map((item) => {
                  const active =
                    type.trim().toLowerCase() === item.toLowerCase();
                  return (
                    <m.button
                      key={item}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={IOS_SPRING}
                      onClick={() => setType(item)}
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

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Starting Stage
              </label>
              <Select
                value={stage}
                onChange={(e) => setStage(e.target.value as VibeStage)}
              >
                {VIBE_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Core Idea
              </label>
              <Textarea
                placeholder="Short summary of the idea..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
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
                Create Experiment
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
