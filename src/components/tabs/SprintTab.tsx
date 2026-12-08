import { useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  FlaskConical,
  ListTodo,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Trophy,
} from "lucide-react";
import { useLifeOS } from "@/context/LifeOSContext";
import { ContentStage } from "@/types/life-os";
import { DEFAULT_SPRINT_LABELS } from "@/data/presets";
import { COLLAPSE_SPRING, IOS_SPRING } from "@/lib/motion";
import { cn, formatShortDate, getTodayIso, offsetDaysIso } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

const CONTENT_STAGES: ContentStage[] = [
  "Idea",
  "Draft",
  "Production",
  "Published",
];

const CONTENT_TYPE_SUGGESTIONS: string[] = [
  "Video",
  "Post",
  "Article",
  "Thread",
];

function stageBadge(stage: ContentStage) {
  switch (stage) {
    case "Idea":
      return "outline" as const;
    case "Draft":
      return "blue" as const;
    case "Production":
      return "amber" as const;
    case "Published":
      return "accent" as const;
  }
}

export function SprintTab() {
  const {
    data,
    updateSprint,
    addContentItem,
    updateContentItem,
    deleteContentItem,
    restoreContentItem,
    addBrainDump,
    deleteBrainDump,
    restoreBrainDump,
    convertDumpToTask,
    convertDumpToVibeLab,
    addWin,
    deleteWin,
    restoreWin,
  } = useLifeOS();

  const [dumpInput, setDumpInput] = useState("");
  const [winInput, setWinInput] = useState("");

  // Content modal & collapsible state
  const [contentOpen, setContentOpen] = useState(true);
  const [contentModalOpen, setContentModalOpen] = useState(false);
  const [contentTitle, setContentTitle] = useState("");
  const [contentType, setContentType] = useState("Video");
  const [contentStage, setContentStage] = useState<ContentStage>("Idea");
  const [contentChannel, setContentChannel] = useState("");
  const [contentNotes, setContentNotes] = useState("");

  const { sprint } = data;

  const sprintPct = (() => {
    const ratios = [
      sprint.productsTarget > 0
        ? Math.min(1, sprint.productsShipped / sprint.productsTarget)
        : 1,
      sprint.videosTarget > 0
        ? Math.min(1, sprint.videosUploaded / sprint.videosTarget)
        : 1,
      sprint.focusTarget > 0
        ? Math.min(1, sprint.focusHours / sprint.focusTarget)
        : 1,
    ];
    return Math.round(((ratios[0] + ratios[1] + ratios[2]) / 3) * 100);
  })();

  const handleAddContent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentTitle.trim()) return;
    addContentItem({
      title: contentTitle.trim(),
      contentType: contentType.trim() || "Post",
      stage: contentStage,
      channel: contentChannel.trim() || "Main Channel",
      notes: contentNotes.trim(),
    });
    setContentTitle("");
    setContentNotes("");
    setContentModalOpen(false);
  };

  const advanceContentStage = (id: string, current: ContentStage) => {
    const idx = CONTENT_STAGES.indexOf(current);
    const next = CONTENT_STAGES[Math.min(CONTENT_STAGES.length - 1, idx + 1)];
    updateContentItem(id, { stage: next });
  };

  const handleDeleteContent = (id: string) => {
    const removed = deleteContentItem(id);
    if (!removed) return;
    toast("Content removed", {
      description: removed.item.title,
      action: {
        label: "Undo",
        onClick: () => restoreContentItem(removed.item, removed.index),
      },
    });
  };

  const handleDumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dumpInput.trim()) return;
    addBrainDump(dumpInput);
    setDumpInput("");
  };

  const handleDeleteDump = (id: string) => {
    const removed = deleteBrainDump(id);
    if (!removed) return;
    toast("Thought removed", {
      description: removed.item.text,
      action: {
        label: "Undo",
        onClick: () => restoreBrainDump(removed.item, removed.index),
      },
    });
  };

  const handleWinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!winInput.trim()) return;
    addWin(winInput);
    setWinInput("");
  };

  const handleDeleteWin = (id: string) => {
    const removed = deleteWin(id);
    if (!removed) return;
    toast("Win removed", {
      description: removed.item.text,
      action: {
        label: "Undo",
        onClick: () => restoreWin(removed.item, removed.index),
      },
    });
  };

  const handleResetWeek = () => {
    const previous = {
      productsShipped: sprint.productsShipped,
      videosUploaded: sprint.videosUploaded,
      focusHours: sprint.focusHours,
      startDate: sprint.startDate,
      endDate: sprint.endDate,
    };
    updateSprint({
      productsShipped: 0,
      videosUploaded: 0,
      focusHours: 0,
      startDate: getTodayIso(),
      endDate: offsetDaysIso(6),
    });
    toast("Weekly sprint reset", {
      description: "All 3 weekly counters were reset to 0.",
      action: {
        label: "Undo",
        onClick: () => updateSprint(previous),
      },
    });
  };

  const productsLabel =
    sprint.productsLabel?.trim() || DEFAULT_SPRINT_LABELS.productsLabel;
  const videosLabel =
    sprint.videosLabel?.trim() || DEFAULT_SPRINT_LABELS.videosLabel;
  const focusLabel =
    sprint.focusLabel?.trim() || DEFAULT_SPRINT_LABELS.focusLabel;

  return (
    <div className="space-y-4">
      {/* 7-Day Sprint Tracker */}
      <Card>
        <CardHeader className="flex-col gap-3 space-y-0 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{sprint.sprintName}</CardTitle>
              <Badge variant="accent" className="tabular-nums">
                {sprintPct}% complete
              </Badge>
            </div>
            <p className="mt-0.5 tabular-nums text-[11px] text-[var(--text-muted)]">
              {formatShortDate(sprint.startDate)} -{" "}
              {formatShortDate(sprint.endDate)}
            </p>
          </div>
          <div className="flex w-full items-center gap-2.5 sm:w-auto">
            <div className="flex-1 sm:w-44">
              <Progress value={sprintPct} className="h-2" />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="sprint-reset-week-btn"
              onClick={handleResetWeek}
              className="h-7 shrink-0 px-2.5 text-[11px]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Week
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <SprintCounterCard
            label={productsLabel}
            value={sprint.productsShipped}
            target={sprint.productsTarget}
            step={1}
            onLabelChange={(nextLabel) =>
              updateSprint({
                productsLabel:
                  nextLabel.trim() || DEFAULT_SPRINT_LABELS.productsLabel,
              })
            }
            onValueChange={(v) =>
              updateSprint({ productsShipped: Math.max(0, v) })
            }
            onTargetChange={(t) =>
              updateSprint({ productsTarget: Math.max(1, t) })
            }
          />
          <SprintCounterCard
            label={videosLabel}
            value={sprint.videosUploaded}
            target={sprint.videosTarget}
            step={1}
            onLabelChange={(nextLabel) =>
              updateSprint({
                videosLabel:
                  nextLabel.trim() || DEFAULT_SPRINT_LABELS.videosLabel,
              })
            }
            onValueChange={(v) =>
              updateSprint({ videosUploaded: Math.max(0, v) })
            }
            onTargetChange={(t) =>
              updateSprint({ videosTarget: Math.max(1, t) })
            }
          />
          <SprintCounterCard
            label={focusLabel}
            value={sprint.focusHours}
            target={sprint.focusTarget}
            step={0.5}
            unit="h"
            onLabelChange={(nextLabel) =>
              updateSprint({
                focusLabel:
                  nextLabel.trim() || DEFAULT_SPRINT_LABELS.focusLabel,
              })
            }
            onValueChange={(v) =>
              updateSprint({
                focusHours: Math.max(0, Number(v.toFixed(1))),
              })
            }
            onTargetChange={(t) =>
              updateSprint({ focusTarget: Math.max(1, t) })
            }
          />
        </CardContent>
      </Card>

      {/* Content Bank + Brain Dump + Wall of Wins */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Collapsible Content Bank */}
        <Card className="min-w-0 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 px-4 py-3">
            <button
              type="button"
              onClick={() => setContentOpen((o) => !o)}
              aria-expanded={contentOpen}
              className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
            >
              <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold tracking-[-0.015em]">
                    Content Bank
                  </span>
                  <Badge variant="outline" className="tabular-nums">
                    {data.contentBank.length}
                  </Badge>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-200",
                      contentOpen && "rotate-180"
                    )}
                  />
                </div>
                <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                  Idea → Draft → Production → Published
                </p>
              </div>
            </button>
            <LowEnergyLockedButton
              label="Add Content"
              lockMessage="Rest today, create tomorrow."
              onClick={() => setContentModalOpen(true)}
            />
          </div>

          <AnimatePresence initial={false}>
            {contentOpen ? (
              <m.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={COLLAPSE_SPRING}
                className="overflow-hidden"
              >
                <div className="space-y-2 border-t border-[var(--border-subtle)] px-4 pb-4 pt-3">
                  {data.contentBank.length === 0 ? (
                    <div className="flex flex-col items-center gap-2.5 rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center">
                      <p className="text-xs text-[var(--text-muted)]">
                        No content queued yet.
                      </p>
                      <LowEnergyLockedButton
                        label="Add Content"
                        lockMessage="Rest today, create tomorrow."
                        noticeAlign="center"
                        onClick={() => setContentModalOpen(true)}
                      />
                    </div>
                  ) : (
                    <AnimatePresence initial={false}>
                      {data.contentBank.map((item) => (
                        <m.div
                          key={item.id}
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.97 }}
                          transition={IOS_SPRING}
                          className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border-subtle)] p-3.5 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-xs font-semibold">
                                {item.title}
                              </span>
                              <Badge variant={stageBadge(item.stage)}>
                                {item.stage}
                              </Badge>
                              <Badge variant="outline">
                                {item.contentType || "Video"}
                              </Badge>
                            </div>
                            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                              <span className="font-medium text-[var(--text-secondary)]">
                                {item.channel}
                              </span>
                              {item.notes ? ` · ${item.notes}` : ""}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {item.stage !== "Published" ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  advanceContentStage(item.id, item.stage)
                                }
                                className="h-7 px-2.5 text-[11px]"
                              >
                                Next stage
                                <ArrowRight className="h-3 w-3" />
                              </Button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => handleDeleteContent(item.id)}
                              aria-label="Delete content item"
                              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--priority-soft-bg)] hover:text-[var(--priority)] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </m.div>
                      ))}
                    </AnimatePresence>
                  )}
                </div>
              </m.div>
            ) : null}
          </AnimatePresence>
        </Card>

        {/* Right Stack: Quick Brain Dump + Wall of Wins */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          {/* Quick Brain Dump (kept fully open in Low-Energy Mode) */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Brain Dump</CardTitle>
              <p className="text-[11px] text-[var(--text-muted)]">
                Quick notes to turn into tasks or Lab ideas
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={handleDumpSubmit} className="flex gap-2">
                <Input
                  placeholder="Capture a thought & press Enter..."
                  value={dumpInput}
                  onChange={(e) => setDumpInput(e.target.value)}
                />
                <Button type="submit" variant="default" size="sm">
                  Add
                </Button>
              </form>

              <div className="space-y-1.5">
                {data.brainDump.length === 0 ? (
                  <p className="py-2 text-center text-[11px] text-[var(--text-muted)]">
                    Nothing here yet.
                  </p>
                ) : (
                  <AnimatePresence initial={false}>
                    {data.brainDump.map((item) => (
                      <m.div
                        key={item.id}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={IOS_SPRING}
                        className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] p-3"
                      >
                      <p className="text-xs text-[var(--text-primary)]">
                        {item.text}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2.5 text-[10px]"
                            onClick={() => {
                              convertDumpToTask(item.id);
                            }}
                          >
                            <ListTodo className="h-3 w-3" />
                            To Task
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2.5 text-[10px]"
                            onClick={() => {
                              convertDumpToVibeLab(item.id);
                            }}
                          >
                            <FlaskConical className="h-3 w-3" />
                            To Lab
                          </Button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteDump(item.id)}
                          aria-label="Delete brain dump item"
                          className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--priority)] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </m.div>
                  ))}
                  </AnimatePresence>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Wall of Wins */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[var(--warm)]" />
                Wall of Wins
              </CardTitle>
              <p className="text-[11px] text-[var(--text-muted)]">
                Small wins and daily progress
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={handleWinSubmit} className="flex gap-2">
                <Input
                  placeholder="Write down a win from today..."
                  value={winInput}
                  onChange={(e) => setWinInput(e.target.value)}
                />
                <Button type="submit" variant="primary" size="sm">
                  Save
                </Button>
              </form>

              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                <AnimatePresence initial={false}>
                  {data.wins.map((win) => (
                    <m.div
                      key={win.id}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={IOS_SPRING}
                      className="group flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] px-3 py-2.5"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        <div className="min-w-0">
                          <p className="text-xs text-[var(--text-primary)]">
                            {win.text}
                          </p>
                          <p className="mt-0.5 tabular-nums text-[10px] text-[var(--text-muted)]">
                            {formatShortDate(win.date)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteWin(win.id)}
                        aria-label="Delete win"
                        className="rounded-lg p-1 text-[var(--text-muted)] opacity-100 hover:text-[var(--priority)] sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </m.div>
                  ))}
                </AnimatePresence>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Content Modal */}
      <Dialog open={contentModalOpen} onOpenChange={setContentModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Content Item</DialogTitle>
            <DialogDescription>
              Add an idea to your weekly queue.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddContent} className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Title
              </label>
              <Input
                autoFocus
                required
                placeholder="e.g. Why Minimalist Systems Scale Solo Output"
                value={contentTitle}
                onChange={(e) => setContentTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Content Type
              </label>
              <Input
                required
                placeholder="e.g. Video, Post, Article, Newsletter..."
                value={contentType}
                onChange={(e) => setContentType(e.target.value)}
              />
              <div className="flex flex-wrap gap-1.5">
                {CONTENT_TYPE_SUGGESTIONS.map((item) => {
                  const active =
                    contentType.trim().toLowerCase() === item.toLowerCase();
                  return (
                    <m.button
                      key={item}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={IOS_SPRING}
                      onClick={() => setContentType(item)}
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

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Stage
                </label>
                <Select
                  value={contentStage}
                  onChange={(e) =>
                    setContentStage(e.target.value as ContentStage)
                  }
                >
                  {CONTENT_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Channel or Platform
                </label>
                <Input
                  placeholder="e.g. YouTube, X, Substack"
                  value={contentChannel}
                  onChange={(e) => setContentChannel(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Notes
              </label>
              <Textarea
                placeholder="Hook, outline, or visual notes..."
                value={contentNotes}
                onChange={(e) => setContentNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setContentModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Add Content
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SprintCounterCard({
  label,
  value,
  target,
  step,
  unit = "",
  onLabelChange,
  onValueChange,
  onTargetChange,
}: {
  label: string;
  value: number;
  target: number;
  step: number;
  unit?: string;
  onLabelChange: (label: string) => void;
  onValueChange: (val: number) => void;
  onTargetChange: (target: number) => void;
}) {
  const [editingLabel, setEditingLabel] = useState(false);
  const [draftLabel, setDraftLabel] = useState(label);

  const pct =
    target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;

  const startEditLabel = () => {
    setDraftLabel(label);
    setEditingLabel(true);
  };

  const commitLabel = () => {
    const clean = draftLabel.trim();
    if (clean && clean !== label) {
      onLabelChange(clean);
    }
    setEditingLabel(false);
  };

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
      <div className="flex items-center justify-between gap-2">
        {editingLabel ? (
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <Input
              autoFocus
              value={draftLabel}
              onChange={(e) => setDraftLabel(e.target.value)}
              onBlur={commitLabel}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitLabel();
                } else if (e.key === "Escape") {
                  setEditingLabel(false);
                }
              }}
              aria-label="Edit counter label"
              className="h-6 flex-1 px-2 text-[11px]"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={commitLabel}
              aria-label="Save counter label"
              className="rounded-md p-1 text-[var(--accent)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <Check className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={startEditLabel}
            title="Click to rename counter"
            className="group flex min-w-0 items-center gap-1 text-left text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <span className="truncate">{label}</span>
            <Pencil className="h-2.5 w-2.5 shrink-0 text-[var(--text-muted)] opacity-60 transition-opacity group-hover:opacity-100" />
          </button>
        )}
        <span className="shrink-0 tabular-nums text-[11px] text-[var(--text-muted)]">
          {pct}%
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-baseline gap-1 tabular-nums">
          <span className="text-lg font-semibold">
            {value}
            {unit}
          </span>
          <span className="text-xs text-[var(--text-muted)]">
            / {target}
            {unit}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => onValueChange(value - step)}
            aria-label={`Decrease ${label}`}
          >
            <Minus className="h-3 w-3" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => onValueChange(value + step)}
            aria-label={`Increase ${label}`}
          >
            <Plus className="h-3 w-3" />
          </Button>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Progress value={pct} className="flex-1" />
        <input
          type="number"
          min={1}
          aria-label={`Target for ${label}`}
          value={target}
          onChange={(e) => onTargetChange(Number(e.target.value) || 1)}
          className="h-6 w-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 text-center tabular-nums text-[10px]"
        />
      </div>
    </div>
  );
}
