import { useMemo, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, m } from "framer-motion";
import { toast } from "sonner";
import {
  BatteryLow,
  Briefcase,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  GripVertical,
  ListChecks,
  Package,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import { useLifeOS } from "@/context/LifeOSContext";
import { Task, TaskTag, TimeBlock } from "@/types/life-os";
import { getCategoryColorHex, getPaletteColorHex } from "@/lib/categories";
import { fireCelebration } from "@/lib/celebrate";
import { COLLAPSE_SPRING, IOS_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { formatFromUsd, getSecondaryCurrency } from "@/services/currency";
import { MetricCarousel } from "@/components/dashboard/MetricCarousel";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const TASK_TAGS: TaskTag[] = ["Priority", "Sprint", "Low-Energy"];

export function DashboardTab() {
  const {
    data,
    theme,
    exchangeRates,
    setLowEnergyMode,
    setQuickAddTaskOpen,
    toggleTask,
    deleteTask,
    restoreTask,
    reorderTasks,
    addTimeBlock,
    updateTimeBlock,
    deleteTimeBlock,
    restoreTimeBlock,
    reorderTimeBlocks,
    setActiveTab,
  } = useLifeOS();

  const [tagFilter, setTagFilter] = useState<"All" | TaskTag>("All");

  // Collapsible accordion states
  const [scheduleOpen, setScheduleOpen] = useState(true);
  const [checklistOpen, setChecklistOpen] = useState(true);

  // Time block modal
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<TimeBlock | null>(null);
  const [blockTitle, setBlockTitle] = useState("");
  const [blockCategory, setBlockCategory] = useState<string>(
    () => data.categories[0]?.name ?? "Career"
  );
  const [blockStart, setBlockStart] = useState("09:00");
  const [blockEnd, setBlockEnd] = useState("10:30");
  const [blockNotes, setBlockNotes] = useState("");

  // Drag & drop sensors supporting both desktop pointer and mobile touch
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Memoized KPI calculations
  const { totalTasks, completedTasks, completionPct } = useMemo(() => {
    const total = data.tasks.length;
    const completed = data.tasks.filter((t) => t.completed).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { totalTasks: total, completedTasks: completed, completionPct: pct };
  }, [data.tasks]);

  const activeInterviewsCount = useMemo(
    () => data.jobs.filter((j) => j.status !== "Closed").length,
    [data.jobs]
  );

  const pendingDeliverablesCount = useMemo(
    () => (data.workDeliverables ?? []).filter((d) => !d.completed).length,
    [data.workDeliverables]
  );

  const liveProductsCount = useMemo(
    () => data.projects.filter((p) => p.status === "Live").length,
    [data.projects]
  );

  const totalRevenueUsd = useMemo(
    () =>
      data.projects.reduce(
        (sum, proj) =>
          sum + proj.sales.reduce((s, sale) => s + sale.amountUsd, 0),
        0
      ) + (data.salaryLogs ?? []).reduce((sum, s) => sum + s.amountUsd, 0),
    [data.projects, data.salaryLogs]
  );

  const secondaryCurrency = useMemo(
    () => getSecondaryCurrency(data.displayCurrency, data.activeCurrencies),
    [data.displayCurrency, data.activeCurrencies]
  );

  const carouselSlides = useMemo(
    () => [
      {
        id: "interviews",
        label:
          data.employmentStatus === "Employed"
            ? "Work Deliverables"
            : "Active Interviews",
        value:
          data.employmentStatus === "Employed"
            ? String(pendingDeliverablesCount)
            : String(activeInterviewsCount),
        subtitle:
          data.employmentStatus === "Employed"
            ? data.career?.company || "Day-job duties"
            : data.employmentStatus,
        ctaLabel: "Career",
        icon: <Briefcase className="h-4 w-4 text-[var(--accent)]" />,
        onNavigate: () => setActiveTab("real-work"),
      },
      {
        id: "products",
        label: "Products Live",
        value: String(liveProductsCount),
        subtitle: `${data.projects.length} total tracked`,
        ctaLabel: "Projects",
        icon: <Package className="h-4 w-4 text-[var(--accent)]" />,
        onNavigate: () => setActiveTab("projects"),
      },
      {
        id: "revenue",
        label: "Total Revenue",
        value: formatFromUsd(
          totalRevenueUsd,
          data.displayCurrency,
          exchangeRates.rates
        ),
        secondaryValue: formatFromUsd(
          totalRevenueUsd,
          secondaryCurrency,
          exchangeRates.rates
        ),
        ctaLabel: "Finance",
        accentValue: true,
        icon: <Wallet className="h-4 w-4 text-[var(--accent)]" />,
        onNavigate: () => setActiveTab("finance"),
      },
    ],
    [
      activeInterviewsCount,
      data.career?.company,
      data.displayCurrency,
      data.employmentStatus,
      data.projects.length,
      exchangeRates.rates,
      liveProductsCount,
      pendingDeliverablesCount,
      secondaryCurrency,
      setActiveTab,
      totalRevenueUsd,
    ]
  );

  // Low-Energy Mode shows up to 3 Low-Energy micro-tasks
  const lowEnergyTasks = useMemo(() => {
    const tagged = data.tasks.filter((t) => t.tag === "Low-Energy");
    const incomplete = tagged.filter((t) => !t.completed);
    const complete = tagged.filter((t) => t.completed);
    return [...incomplete, ...complete].slice(0, 3);
  }, [data.tasks]);

  const visibleTasks = useMemo(() => {
    if (tagFilter === "All") return data.tasks;
    return data.tasks.filter((t) => t.tag === tagFilter);
  }, [data.tasks, tagFilter]);

  const handleToggleTask = (id: string) => {
    const completed = toggleTask(id);
    if (completed) {
      const willHit100 =
        totalTasks > 0 && completedTasks + 1 >= totalTasks;
      if (willHit100) {
        fireCelebration(theme);
      }
    }
  };

  const handleDeleteTask = (id: string) => {
    const removed = deleteTask(id);
    if (!removed) return;
    toast("Task removed", {
      description: removed.item.title,
      action: {
        label: "Undo",
        onClick: () => restoreTask(removed.item, removed.index),
      },
    });
  };

  const handleDeleteBlock = (id: string) => {
    const removed = deleteTimeBlock(id);
    if (!removed) return;
    toast("Schedule block removed", {
      description: removed.item.title,
      action: {
        label: "Undo",
        onClick: () => restoreTimeBlock(removed.item, removed.index),
      },
    });
  };

  const handleTaskDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      reorderTasks(String(active.id), String(over.id));
    }
  };

  const handleBlockDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      reorderTimeBlocks(String(active.id), String(over.id));
    }
  };

  const openNewBlockModal = () => {
    setEditingBlock(null);
    setBlockTitle("");
    setBlockCategory(data.categories[0]?.name ?? "Career");
    setBlockStart("09:00");
    setBlockEnd("10:30");
    setBlockNotes("");
    setBlockModalOpen(true);
  };

  const openEditBlockModal = (block: TimeBlock) => {
    setEditingBlock(block);
    setBlockTitle(block.title);
    setBlockCategory(block.category);
    setBlockStart(block.startTime);
    setBlockEnd(block.endTime);
    setBlockNotes(block.notes ?? "");
    setBlockModalOpen(true);
  };

  const effectiveBlockCategory =
    editingBlock || data.categories.some((c) => c.name === blockCategory)
      ? blockCategory
      : (data.categories[0]?.name ?? "General");

  const handleSaveBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTitle.trim()) return;
    if (editingBlock) {
      updateTimeBlock(editingBlock.id, {
        title: blockTitle.trim(),
        category: effectiveBlockCategory,
        startTime: blockStart,
        endTime: blockEnd,
        notes: blockNotes.trim() || undefined,
      });
    } else {
      addTimeBlock({
        title: blockTitle.trim(),
        category: effectiveBlockCategory,
        startTime: blockStart,
        endTime: blockEnd,
        notes: blockNotes.trim() || undefined,
      });
    }
    setBlockModalOpen(false);
  };

  return (
    <div className="space-y-3.5">
      {/* Full-Width Hero Completion Card with integrated Low-Energy Mode & + Add Task */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="text-xs font-semibold tracking-tight">
                Today&apos;s Completion
              </span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="tabular-nums text-xs text-[var(--text-muted)]">
                {completedTasks}/{totalTasks} tasks
              </span>
              <span className="tabular-nums text-xl font-semibold tracking-[-0.015em] text-[var(--accent)]">
                {completionPct}%
              </span>
            </div>
          </div>

          <Progress value={completionPct} className="h-2" />

          <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <BatteryLow
                className={cn(
                  "h-4 w-4 shrink-0",
                  data.lowEnergyMode
                    ? "text-[var(--warm)]"
                    : "text-[var(--text-muted)]"
                )}
              />
              <span className="truncate text-xs font-medium leading-relaxed">
                Low-Energy Mode
              </span>
              <Switch
                checked={data.lowEnergyMode}
                onCheckedChange={setLowEnergyMode}
                aria-label="Toggle Low-Energy Mode"
              />
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setQuickAddTaskOpen(true)}
              className="h-8 shrink-0 px-3"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Task
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Metric Carousel smoothly hides during Low-Energy Mode */}
      <AnimatePresence initial={false}>
        {!data.lowEnergyMode ? (
          <m.div
            key="dashboard-metric-carousel-wrap"
            data-testid="dashboard-metric-carousel-wrap"
            initial={{ height: 0, opacity: 0, scale: 0.96 }}
            animate={{ height: "auto", opacity: 1, scale: 1 }}
            exit={{ height: 0, opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <MetricCarousel slides={carouselSlides} />
          </m.div>
        ) : null}
      </AnimatePresence>

      {/* Main Content Area: Low-Energy Mode vs Full Collapsible Workspace */}
      {data.lowEnergyMode ? (
        <div className="grid gap-3.5 lg:grid-cols-3">
          <Card className="min-w-0 lg:col-span-2">
            <CardContent className="space-y-2.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold tracking-tight">
                    Gentle Focus
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Up to 3 light tasks. One step at a time.
                  </p>
                </div>
                <Badge variant="amber">Max 3 shown</Badge>
              </div>
              {lowEnergyTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
                  No Low-Energy tasks yet. Add one to start light.
                </div>
              ) : (
                lowEnergyTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                    >
                      <TaskCheckbox checked={task.completed} />
                      <span
                        className={cn(
                          "truncate text-xs font-medium leading-relaxed",
                          task.completed &&
                            "line-through text-[var(--text-muted)]"
                        )}
                      >
                        {task.title}
                      </span>
                    </button>
                    <Badge variant="outline" className="gap-1.5">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: getCategoryColorHex(
                            task.category,
                            data.categories
                          ),
                        }}
                      />
                      {task.category}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid gap-3.5 lg:grid-cols-12">
          {/* Collapsible Schedule Accordion */}
          <Card className="min-w-0 lg:col-span-5">
            <div className="flex items-center justify-between gap-2 px-4 py-3">
              <button
                type="button"
                onClick={() => setScheduleOpen((o) => !o)}
                aria-expanded={scheduleOpen}
                className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
              >
                <CalendarClock className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="truncate text-sm font-semibold tracking-tight">
                  Schedule
                </span>
                <Badge variant="outline" className="tabular-nums">
                  {data.timeBlocks.length}
                </Badge>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-200",
                    scheduleOpen && "rotate-180"
                  )}
                />
              </button>
              <Button variant="outline" size="sm" onClick={openNewBlockModal}>
                <Plus className="h-3.5 w-3.5" />
                Block
              </Button>
            </div>

            <AnimatePresence initial={false}>
              {scheduleOpen ? (
                <m.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={COLLAPSE_SPRING}
                  className="overflow-hidden"
                >
                  <div className="space-y-2.5 border-t border-[var(--border-subtle)] px-4 pb-4 pt-3">
                    <div className="flex flex-nowrap items-center gap-3 overflow-x-auto no-scrollbar pb-0.5 text-[11px] text-[var(--text-muted)]">
                      {data.categories.map((cat) => (
                        <span
                          key={cat.id}
                          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap"
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: getPaletteColorHex(cat.color),
                            }}
                          />
                          {cat.name}
                        </span>
                      ))}
                    </div>

                    {data.timeBlocks.length === 0 ? (
                      <div className="flex flex-col items-center gap-2.5 rounded-xl border border-dashed border-[var(--border-subtle)] p-5 text-center">
                        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                          Nothing scheduled yet.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={openNewBlockModal}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Block
                        </Button>
                      </div>
                    ) : (
                      <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleBlockDragEnd}
                      >
                        <SortableContext
                          items={data.timeBlocks.map((b) => b.id)}
                          strategy={verticalListSortingStrategy}
                        >
                          <div className="space-y-2">
                            {data.timeBlocks.map((block) => (
                              <SortableScheduleBlock
                                key={block.id}
                                block={block}
                                colorHex={getCategoryColorHex(
                                  block.category,
                                  data.categories
                                )}
                                onEdit={openEditBlockModal}
                                onDelete={handleDeleteBlock}
                              />
                            ))}
                          </div>
                        </SortableContext>
                      </DndContext>
                    )}
                  </div>
                </m.div>
              ) : null}
            </AnimatePresence>
          </Card>

          {/* Right Column: Collapsible Checklist */}
          <div className="min-w-0 space-y-3.5 lg:col-span-7">
            <Card>
              <div className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setChecklistOpen((o) => !o)}
                  aria-expanded={checklistOpen}
                  className="flex min-w-0 items-center gap-2 text-left cursor-pointer"
                >
                  <ListChecks className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span className="truncate text-sm font-semibold tracking-tight">
                    Checklist
                  </span>
                  <Badge variant="outline" className="tabular-nums">
                    {completedTasks}/{totalTasks}
                  </Badge>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-200",
                      checklistOpen && "rotate-180"
                    )}
                  />
                </button>

                <div className="flex flex-wrap items-center gap-1">
                  {(["All", ...TASK_TAGS] as const).map((tag) => {
                    const active = tagFilter === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setTagFilter(tag)}
                        className={cn(
                          "relative rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                          active
                            ? "text-[var(--accent-ink)] font-semibold"
                            : "text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                        )}
                      >
                        {active ? (
                          <m.span
                            layoutId="dashboard-task-filter"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                          />
                        ) : null}
                        <span className="relative z-10">{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence initial={false}>
                {checklistOpen ? (
                  <m.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={COLLAPSE_SPRING}
                    className="overflow-hidden"
                  >
                    <div className="space-y-1.5 border-t border-[var(--border-subtle)] px-4 pb-4 pt-3">
                      {visibleTasks.length === 0 ? (
                        <div className="flex flex-col items-center gap-2.5 rounded-xl border border-dashed border-[var(--border-subtle)] p-5 text-center">
                          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                            {data.tasks.length === 0
                              ? "No tasks yet."
                              : "No tasks match this filter."}
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setQuickAddTaskOpen(true)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add Task
                          </Button>
                        </div>
                      ) : (
                        <DndContext
                          sensors={sensors}
                          collisionDetection={closestCenter}
                          onDragEnd={handleTaskDragEnd}
                        >
                          <SortableContext
                            items={visibleTasks.map((t) => t.id)}
                            strategy={verticalListSortingStrategy}
                          >
                            <div className="space-y-1.5">
                              {visibleTasks.map((task) => (
                                <SortableTaskRow
                                  key={task.id}
                                  task={task}
                                  colorHex={getCategoryColorHex(
                                    task.category,
                                    data.categories
                                  )}
                                  onToggle={handleToggleTask}
                                  onDelete={handleDeleteTask}
                                />
                              ))}
                            </div>
                          </SortableContext>
                        </DndContext>
                      )}
                    </div>
                  </m.div>
                ) : null}
              </AnimatePresence>
            </Card>
          </div>
        </div>
      )}

      {/* Add/Edit Time Block Dialog */}
      <Dialog open={blockModalOpen} onOpenChange={setBlockModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingBlock ? "Edit Schedule Block" : "Add Schedule Block"}
            </DialogTitle>
            <DialogDescription>
              Add a time block to today&apos;s schedule.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveBlock} className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Block Title
              </label>
              <Input
                autoFocus
                required
                placeholder="e.g. Deep Build Session"
                value={blockTitle}
                onChange={(e) => setBlockTitle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Category
                </label>
                <Select
                  value={effectiveBlockCategory}
                  onChange={(e) => setBlockCategory(e.target.value)}
                >
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                  {editingBlock &&
                  !data.categories.some(
                    (c) => c.name === effectiveBlockCategory
                  ) ? (
                    <option value={effectiveBlockCategory}>
                      {effectiveBlockCategory}
                    </option>
                  ) : null}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Start
                </label>
                <Input
                  type="time"
                  required
                  value={blockStart}
                  onChange={(e) => setBlockStart(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  End
                </label>
                <Input
                  type="time"
                  required
                  value={blockEnd}
                  onChange={(e) => setBlockEnd(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Notes (optional)
              </label>
              <Input
                placeholder="What would make this session feel complete?"
                value={blockNotes}
                onChange={(e) => setBlockNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setBlockModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                {editingBlock ? "Save Changes" : "Add Block"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TaskCheckbox({ checked }: { checked: boolean }) {
  return (
    <m.span
      animate={{ scale: checked ? [1, 1.18, 1] : 1 }}
      whileTap={{ scale: 0.9 }}
      transition={IOS_SPRING}
      className={cn(
        "flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors",
        checked
          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
          : "border-[var(--border-subtle)]"
      )}
    >
      {checked ? (
        <m.span
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 24 }}
        >
          <Check className="h-3 w-3" />
        </m.span>
      ) : null}
    </m.span>
  );
}

function SortableTaskRow({
  task,
  colorHex,
  onToggle,
  onDelete,
}: {
  task: Task;
  colorHex: string;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 transition-colors hover:border-[var(--text-muted)]/40",
        !isDragging && "[contain:layout_paint]",
        isDragging && "z-20 opacity-90 shadow-md ring-1 ring-[var(--accent)]/45"
      )}
    >
      <button
        type="button"
        aria-label="Drag to reorder task"
        {...attributes}
        {...listeners}
        className="touch-none rounded-md p-1 text-[var(--text-muted)]/70 hover:text-[var(--text-primary)] cursor-grab active:cursor-grabbing"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={() => onToggle(task.id)}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
      >
        <TaskCheckbox checked={task.completed} />
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "truncate text-xs font-medium leading-relaxed",
              task.completed && "line-through text-[var(--text-muted)]"
            )}
          >
            {task.title}
          </p>
          <div className="mt-0.5 flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: colorHex }}
              />
              {task.category}
            </span>
            {task.time ? (
              <span className="tabular-nums inline-flex items-center gap-0.5">
                <Clock className="h-2.5 w-2.5" />
                {task.time}
              </span>
            ) : null}
          </div>
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1.5">
        <Badge
          variant={
            task.tag === "Priority"
              ? "priority"
              : task.tag === "Sprint"
                ? "accent"
                : "default"
          }
        >
          {task.tag}
        </Badge>
        <button
          type="button"
          onClick={() => onDelete(task.id)}
          aria-label="Delete task"
          className="rounded-lg p-1 text-[var(--text-muted)] opacity-100 hover:bg-[var(--priority-soft-bg)] hover:text-[var(--priority)] sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function SortableScheduleBlock({
  block,
  colorHex,
  onEdit,
  onDelete,
}: {
  block: TimeBlock;
  colorHex: string;
  onEdit: (block: TimeBlock) => void;
  onDelete: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: block.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    borderLeftColor: colorHex,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] border-l-[3px] bg-[var(--bg-canvas)] p-2.5",
        !isDragging && "[contain:layout_paint]",
        isDragging && "z-20 opacity-90 shadow-md ring-1 ring-[var(--accent)]/45"
      )}
    >
      <button
        type="button"
        aria-label="Drag to reorder schedule block"
        {...attributes}
        {...listeners}
        className="mt-0.5 touch-none rounded-md p-1 text-[var(--text-muted)]/70 hover:text-[var(--text-primary)] cursor-grab active:cursor-grabbing"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="tabular-nums text-[11px] font-medium text-[var(--text-muted)]">
            {block.startTime} - {block.endTime}
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">
            {block.category}
          </span>
        </div>
        <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)]">
          {block.title}
        </p>
        {block.notes ? (
          <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
            {block.notes}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={() => onEdit(block)}
          aria-label="Edit time block"
          className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(block.id)}
          aria-label="Delete time block"
          className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--priority-soft-bg)] hover:text-[var(--priority)] cursor-pointer"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
