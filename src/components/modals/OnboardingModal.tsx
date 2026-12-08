import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BatteryLow,
  Briefcase,
  CalendarClock,
  Check,
  CheckCircle2,
  Cloud,
  Flame,
  FlaskConical,
  ListChecks,
  Moon,
  MoveHorizontal,
  Package,
  Palette,
  Plus,
  Rocket,
  Sun,
  User,
  Wallet,
} from "lucide-react";
import { useLifeOS } from "@/context/LifeOSContext";
import { DisplayCurrency } from "@/types/life-os";
import { STARTER_PRESETS } from "@/data/presets";
import { getPaletteColorHex } from "@/lib/categories";
import { CurrencyPicker } from "@/components/ui/currency-picker";
import { fireCelebration } from "@/lib/celebrate";
import { IOS_SPRING } from "@/lib/motion";
import { cn, getTodayIso, offsetDaysIso } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SolaceLogo } from "@/components/ui/solace-logo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { ONBOARDING_STORAGE_KEY } from "@/lib/constants";
export { ONBOARDING_STORAGE_KEY };
const TOTAL_STEPS = 5;

interface OnboardingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STEP_META = [
  {
    title: "Make it yours",
    description: "A calm workspace that adapts to your energy.",
  },
  {
    title: "Your day, at your pace",
    description: "Plan today with Schedule, Checklist, and Low-Energy Mode.",
  },
  {
    title: "Career and weekly rhythm",
    description: "Keep job progress and weekly goals in their own spaces.",
  },
  {
    title: "From ideas to income",
    description: "Explore freely in Lab, then promote winners to Projects.",
  },
  {
    title: "Tips and cloud sync",
    description: "Three quick gestures to get around faster.",
  },
] as const;

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 36 : -36,
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -36 : 36,
    opacity: 0,
    scale: 0.985,
  }),
};

export function OnboardingModal({ open, onOpenChange }: OnboardingModalProps) {
  const {
    data,
    theme,
    setTheme,
    updateProfile,
    toggleActiveCurrency,
    exchangeRates,
    setLowEnergyMode,
    applyPresetStructure,
    addTask,
    addProject,
    addVibeExperiment,
    setActiveTab,
  } = useLifeOS();

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);

  // Step 1 currency limit feedback
  const [currencyHint, setCurrencyHint] = useState<string | null>(null);
  const currencyTimerRef = useRef<number | null>(null);

  // Step 2 live task input
  const [taskDraft, setTaskDraft] = useState("");
  const [addedTasks, setAddedTasks] = useState<string[]>([]);

  // Step 4 optional quick-add form
  const [quickKind, setQuickKind] = useState<"lab" | "project">("lab");
  const [ideaDraft, setIdeaDraft] = useState("");
  const [createdIdeas, setCreatedIdeas] = useState<
    { kind: "lab" | "project"; name: string }[]
  >([]);

  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setStep(0);
      setDirection(1);
      setCurrencyHint(null);
      setTaskDraft("");
      setAddedTasks([]);
      setQuickKind("lab");
      setIdeaDraft("");
      setCreatedIdeas([]);
    }
    prevOpenRef.current = open;
  }, [open]);

  useEffect(() => {
    return () => {
      if (currencyTimerRef.current !== null) {
        window.clearTimeout(currencyTimerRef.current);
      }
    };
  }, []);

  const markOnboarded = () => {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, "true");
    } catch {
      // ignore storage errors
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      markOnboarded();
    }
    onOpenChange(nextOpen);
  };

  const goStep = useCallback(
    (nextStep: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_STEPS - 1, nextStep));
      if (clamped === step) return;
      setDirection(clamped > step ? 1 : -1);
      setStep(clamped);
    },
    [step]
  );

  // Keyboard arrow navigation when not typing in form fields
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goStep(step + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goStep(step - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goStep, open, step]);

  const handleSkip = () => {
    markOnboarded();
    onOpenChange(false);
  };

  const handleLaunch = () => {
    markOnboarded();
    onOpenChange(false);
    setActiveTab("dashboard");
    fireCelebration(theme);
  };

  const handleToggleCurrency = (code: DisplayCurrency): boolean => {
    const result = toggleActiveCurrency(code);
    if (!result.ok) {
      const message =
        result.reason === "min-one"
          ? "Keep at least 1 currency selected."
          : "You can pick up to 4 currencies.";
      setCurrencyHint(message);
      if (currencyTimerRef.current !== null) {
        window.clearTimeout(currencyTimerRef.current);
      }
      currencyTimerRef.current = window.setTimeout(() => {
        setCurrencyHint(null);
        currencyTimerRef.current = null;
      }, 2400);
      return false;
    }
    setCurrencyHint(null);
    return true;
  };

  const effectiveCategory = data.categories[0]?.name ?? "Work";

  const handleAddSampleTask = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = taskDraft.trim();
    if (!clean) return;
    addTask({
      title: clean,
      category: effectiveCategory,
      tag: data.lowEnergyMode ? "Low-Energy" : "Priority",
    });
    setAddedTasks((prev) => [clean, ...prev]);
    setTaskDraft("");
  };

  const handleAddQuickIdea = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = ideaDraft.trim();
    if (!clean) return;
    if (quickKind === "lab") {
      addVibeExperiment({
        name: clean,
        type: "Web App",
        stage: "Concept",
        summary: "Started during setup.",
      });
    } else {
      addProject({
        name: clean,
        category: "Digital Product",
        platform: "Gumroad",
        priceUsd: 15,
        originalCurrency: "USD",
        originalAmount: 15,
        status: "Idea",
        startDate: getTodayIso(),
        targetDate: offsetDaysIso(14),
        notes: "Added during setup.",
      });
    }
    setCreatedIdeas((prev) => [{ kind: quickKind, name: clean }, ...prev]);
    setIdeaDraft("");
  };

  const meta = STEP_META[step];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto">
        {/* Top Progress Dots & Skip */}
        <div className="flex items-center justify-between gap-2 pr-7">
          <span
            data-testid="onboarding-step-label"
            className="rounded-full border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] px-2.5 py-0.5 tabular-nums text-[11px] font-semibold text-[var(--accent-soft-text)]"
          >
            Step {step + 1} of {TOTAL_STEPS}
          </span>

          <div
            role="tablist"
            aria-label="Tutorial steps"
            className="flex items-center gap-1.5"
          >
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => {
              const active = idx === step;
              return (
                <m.button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Step ${idx + 1}: ${STEP_META[idx].title}`}
                  data-testid={`onboarding-dot-${idx}`}
                  onClick={() => goStep(idx)}
                  animate={{
                    width: active ? 22 : 6,
                    opacity: active ? 1 : 0.55,
                  }}
                  transition={IOS_SPRING}
                  className={cn(
                    "h-1.5 rounded-full transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--accent)]"
                      : "bg-[var(--text-muted)]/40 hover:bg-[var(--text-muted)]/70"
                  )}
                />
              );
            })}
          </div>

          <button
            type="button"
            data-testid="onboarding-skip-btn"
            onClick={handleSkip}
            className="rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Skip
          </button>
        </div>

        <DialogHeader>
          {step === 0 ? (
            <div data-testid="onboarding-solace-logo" className="mb-0.5">
              <SolaceLogo size={28} wordmarkClassName="text-base" />
            </div>
          ) : null}
          <DialogTitle className="text-lg font-bold tracking-[-0.02em]">
            {meta.title}
          </DialogTitle>
          <DialogDescription>{meta.description}</DialogDescription>
        </DialogHeader>

        {/* Swipeable Animated Step Content */}
        <div className="relative min-h-[292px] overflow-x-hidden py-1">
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            {step === 0 ? (
              <m.div
                key="step-0"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  type: "spring",
                  stiffness: 380,
                  damping: 32,
                  mass: 0.85,
                }}
                drag="x"
                dragDirectionLock
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.14}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -48 || info.velocity.x < -380) {
                    goStep(step + 1);
                  } else if (info.offset.x > 48 || info.velocity.x > 380) {
                    goStep(step - 1);
                  }
                }}
                className="w-full space-y-3.5"
              >
                {/* Display Name */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Display Name
                  </label>
                  <Input
                    data-testid="onboarding-name-input"
                    data-vaul-no-drag
                    onPointerDown={(e) => e.stopPropagation()}
                    placeholder="Your name"
                    value={data.profile.name}
                    onChange={(e) => updateProfile({ name: e.target.value })}
                  />
                </div>

                {/* Live Appearance Toggle */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                    <Palette className="h-3.5 w-3.5 text-[var(--accent)]" />
                    Appearance
                  </label>
                  <div
                    data-vaul-no-drag
                    onPointerDown={(e) => e.stopPropagation()}
                    className="grid grid-cols-2 rounded-2xl border border-[var(--glass-border-outer)] bg-[var(--bg-canvas)] p-1"
                  >
                    {(
                      [
                        { id: "sunny", label: "Light", icon: Sun },
                        { id: "lively-dark", label: "Dark", icon: Moon },
                      ] as const
                    ).map((opt) => {
                      const active = theme === opt.id;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={
                            opt.id === "sunny"
                              ? "onboarding-theme-light"
                              : "onboarding-theme-dark"
                          }
                          aria-pressed={active}
                          onClick={() => setTheme(opt.id)}
                          className={cn(
                            "relative flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition-colors cursor-pointer",
                            active
                              ? "text-[var(--accent-soft-text)] font-semibold"
                              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          )}
                        >
                          {active ? (
                            <m.span
                              layoutId="onboarding-theme-pill"
                              transition={IOS_SPRING}
                              className="absolute inset-0 rounded-xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)]"
                            />
                          ) : null}
                          <Icon className="relative z-10 h-3.5 w-3.5" />
                          <span className="relative z-10">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Starter Preset Picker */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Starter Preset (optional)
                    </label>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      Sets categories & links
                    </span>
                  </div>
                  <div
                    data-vaul-no-drag
                    onPointerDown={(e) => e.stopPropagation()}
                    className="flex flex-wrap gap-1.5"
                  >
                    {STARTER_PRESETS.map((preset) => {
                      const active = data.activePresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`onboarding-preset-${preset.id}`}
                          aria-pressed={active}
                          onClick={() => applyPresetStructure(preset.id)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                            active
                              ? "border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)] font-semibold"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                          )}
                        >
                          <span className="inline-flex items-center gap-0.5">
                            {preset.categories.slice(0, 3).map((cat) => (
                              <span
                                key={cat.id}
                                className="h-1.5 w-1.5 rounded-full"
                                style={{
                                  backgroundColor: getPaletteColorHex(
                                    cat.color
                                  ),
                                }}
                              />
                            ))}
                          </span>
                          <span>{preset.name.split(" / ")[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Up to 4 Preferred Currencies */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Display Currencies
                    </label>
                    <span
                      data-testid="onboarding-currency-count"
                      className="tabular-nums text-[10px] font-medium text-[var(--text-muted)]"
                    >
                      {data.activeCurrencies.length}/4 selected
                    </span>
                  </div>

                  <CurrencyPicker
                    activeCurrencies={data.activeCurrencies}
                    rates={exchangeRates.rates}
                    onToggleCurrency={handleToggleCurrency}
                    surface="canvas"
                    testIdPrefix="onboarding"
                  />

                  {currencyHint ? (
                    <p
                      data-testid="onboarding-currency-hint"
                      className="text-[11px] font-medium text-[var(--warm)]"
                    >
                      {currencyHint}
                    </p>
                  ) : null}
                </div>
              </m.div>
            ) : null}

            {step === 1 ? (
              <m.div
                key="step-1"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  type: "spring",
                  stiffness: 380,
                  damping: 32,
                  mass: 0.85,
                }}
                drag="x"
                dragDirectionLock
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.14}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -48 || info.velocity.x < -380) {
                    goStep(step + 1);
                  } else if (info.offset.x > 48 || info.velocity.x > 380) {
                    goStep(step - 1);
                  }
                }}
                className="w-full space-y-3"
              >
                {/* Schedule + Action Checklist breakdown */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="liquid-glass-card rounded-2xl p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                      Schedule
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                      Time-block your day and color-code each slot.
                    </p>
                  </div>

                  <div className="liquid-glass-card rounded-2xl p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <ListChecks className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                      Action Checklist
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                      Track daily tasks and drag to reorder them.
                    </p>
                  </div>
                </div>

                {/* Live Mini Low-Energy Mode Switch */}
                <div
                  data-vaul-no-drag
                  onPointerDown={(e) => e.stopPropagation()}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-2xl border p-3 transition-colors duration-[450ms]",
                    data.lowEnergyMode
                      ? "border-[var(--warm-soft-border)] bg-[var(--warm-soft-bg)]"
                      : "border-[var(--glass-border-outer)] bg-[var(--bg-canvas)]"
                  )}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className={cn(
                        "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border transition-colors",
                        data.lowEnergyMode
                          ? "border-[var(--warm-soft-border)] bg-[var(--bg-surface)] text-[var(--warm)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                      )}
                    >
                      <BatteryLow className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Low-Energy Mode
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {data.lowEnergyMode
                          ? "Warm amber on. Keeping focus light."
                          : "Flip on to try the warm amber view."}
                      </p>
                    </div>
                  </div>
                  <Switch
                    data-testid="onboarding-low-energy-switch"
                    checked={data.lowEnergyMode}
                    onCheckedChange={setLowEnergyMode}
                    aria-label="Try Low-Energy Mode"
                  />
                </div>

                {/* 1-Line First Task Input */}
                <div
                  data-vaul-no-drag
                  onPointerDown={(e) => e.stopPropagation()}
                  className="space-y-2 rounded-2xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)]/45 p-3"
                >
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Add your first task today
                  </p>
                  <form onSubmit={handleAddSampleTask} className="flex gap-1.5">
                    <Input
                      data-testid="onboarding-task-input"
                      placeholder="e.g. Write launch checklist"
                      value={taskDraft}
                      onChange={(e) => setTaskDraft(e.target.value)}
                      className="flex-1 bg-[var(--bg-surface)]"
                    />
                    <Button
                      data-testid="onboarding-task-add"
                      type="submit"
                      variant="primary"
                      size="sm"
                      className="h-9 shrink-0"
                      disabled={!taskDraft.trim()}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </Button>
                  </form>

                  {addedTasks.length > 0 ? (
                    <div className="space-y-1 pt-0.5">
                      {addedTasks.map((title, idx) => (
                        <div
                          key={`${title}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px]"
                        >
                          <span className="flex min-w-0 items-center gap-1.5 font-medium text-[var(--text-primary)]">
                            <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                            <span className="truncate">{title}</span>
                          </span>
                          <span className="shrink-0 text-[10px] font-medium text-[var(--accent-soft-text)]">
                            Saved to Dashboard
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </m.div>
            ) : null}

            {step === 2 ? (
              <m.div
                key="step-2"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  type: "spring",
                  stiffness: 380,
                  damping: 32,
                  mass: 0.85,
                }}
                drag="x"
                dragDirectionLock
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.14}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -48 || info.velocity.x < -380) {
                    goStep(step + 1);
                  } else if (info.offset.x > 48 || info.velocity.x > 380) {
                    goStep(step - 1);
                  }
                }}
                className="w-full space-y-2.5"
              >
                {/* Career Glass Preview Card */}
                <div className="liquid-glass-card rounded-2xl p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent)]">
                        <Briefcase className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        Career
                      </span>
                    </div>
                    <span className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                      Interviewing | Employed
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                    Track active interviews now, then switch to Employed once
                    hired for day-job tasks and career wins.
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {["Interview pipeline", "Day-job tasks", "Career wins"].map(
                      (pill) => (
                        <Badge key={pill} variant="outline">
                          {pill}
                        </Badge>
                      )
                    )}
                  </div>
                </div>

                {/* Sprint Glass Preview Card */}
                <div className="liquid-glass-card rounded-2xl p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-[var(--warm-soft-border)] bg-[var(--warm-soft-bg)] text-[var(--warm)]">
                      <Flame className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Sprint
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                    Set 7-day targets, queue ideas in the collapsible Content
                    Bank, capture quick thoughts in Brain Dump, and log wins.
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {["7-day targets", "Content Bank", "Brain Dump", "Wins"].map(
                      (pill) => (
                        <Badge key={pill} variant="outline">
                          {pill}
                        </Badge>
                      )
                    )}
                  </div>
                </div>
              </m.div>
            ) : null}

            {step === 3 ? (
              <m.div
                key="step-3"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  type: "spring",
                  stiffness: 380,
                  damping: 32,
                  mass: 0.85,
                }}
                drag="x"
                dragDirectionLock
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.14}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -48 || info.velocity.x < -380) {
                    goStep(step + 1);
                  } else if (info.offset.x > 48 || info.velocity.x > 380) {
                    goStep(step - 1);
                  }
                }}
                className="w-full space-y-3"
              >
                {/* Lab -> Projects Visual Flow */}
                <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="liquid-glass-card rounded-2xl p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <FlaskConical className="h-3.5 w-3.5 text-[var(--accent)]" />
                      Lab
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                      Deadline-free experiments with milestones and session
                      notes.
                    </p>
                  </div>

                  <div className="flex items-center justify-center">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] px-2.5 py-1 text-[10px] font-semibold text-[var(--accent-soft-text)]">
                      <span className="sm:hidden">One-tap promote</span>
                      <ArrowDown className="h-3 w-3 sm:hidden" />
                      <ArrowRight className="hidden h-3.5 w-3.5 sm:block" />
                    </span>
                  </div>

                  <div className="liquid-glass-card rounded-2xl p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <Package className="h-3.5 w-3.5 text-[var(--accent)]" />
                      Projects
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                      Launch timeline, sales dates, and payout tracking.
                    </p>
                  </div>
                </div>

                {/* Optional Skippable 1-Line Quick Add */}
                <div
                  data-vaul-no-drag
                  onPointerDown={(e) => e.stopPropagation()}
                  className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Try adding one now (optional)
                    </span>
                    <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setQuickKind("lab")}
                        className={cn(
                          "rounded-lg px-2 py-0.5 font-medium transition-colors cursor-pointer",
                          quickKind === "lab"
                            ? "bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]"
                            : "text-[var(--text-muted)]"
                        )}
                      >
                        Lab Idea
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickKind("project")}
                        className={cn(
                          "rounded-lg px-2 py-0.5 font-medium transition-colors cursor-pointer",
                          quickKind === "project"
                            ? "bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]"
                            : "text-[var(--text-muted)]"
                        )}
                      >
                        Project
                      </button>
                    </div>
                  </div>

                  <form onSubmit={handleAddQuickIdea} className="flex gap-1.5">
                    <Input
                      data-testid="onboarding-idea-input"
                      placeholder={
                        quickKind === "lab"
                          ? "e.g. Ambient synth web app"
                          : "e.g. Minimal Notion Kit"
                      }
                      value={ideaDraft}
                      onChange={(e) => setIdeaDraft(e.target.value)}
                      className="flex-1 bg-[var(--bg-surface)]"
                    />
                    <Button
                      data-testid="onboarding-idea-add"
                      type="submit"
                      variant="outline"
                      size="sm"
                      className="h-9 shrink-0 rounded-full"
                      disabled={!ideaDraft.trim()}
                    >
                      Add
                    </Button>
                  </form>

                  {createdIdeas.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {createdIdeas.map((item, idx) => (
                        <Badge key={`${item.name}-${idx}`} variant="accent">
                          <CheckCircle2 className="h-3 w-3" />
                          {item.kind === "lab" ? "Lab" : "Project"}: {item.name}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
              </m.div>
            ) : null}

            {step === 4 ? (
              <m.div
                key="step-4"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  type: "spring",
                  stiffness: 380,
                  damping: 32,
                  mass: 0.85,
                }}
                drag="x"
                dragDirectionLock
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.14}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -48 || info.velocity.x < -380) {
                    goStep(step + 1);
                  } else if (info.offset.x > 48 || info.velocity.x > 380) {
                    goStep(step - 1);
                  }
                }}
                className="w-full space-y-2.5"
              >
                <div className="liquid-glass-card flex items-start gap-3 rounded-2xl p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--warm-soft-border)] bg-[var(--warm-soft-bg)] text-[var(--warm)]">
                    <Wallet className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Finance & Daily Rates
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                      Tap the top-right wallet icon for Finance and auto daily
                      exchange rates.
                    </p>
                  </div>
                </div>

                <div className="liquid-glass-card flex items-start gap-3 rounded-2xl p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent)]">
                    <MoveHorizontal className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Bottom Dock Scrubbing
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                      Hold and slide your thumb across the bottom dock to scrub
                      between tabs.
                    </p>
                  </div>
                </div>

                <div className="liquid-glass-card flex items-start gap-3 rounded-2xl p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent)]">
                    <div className="flex items-center gap-0.5">
                      <User className="h-3.5 w-3.5" />
                      <Cloud className="h-3 w-3" />
                    </div>
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Profile & Google Sync
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                      Tap your top-left Profile Avatar for Custom Categories,
                      Currencies, and free Google Sheets, Calendar, and Tasks
                      sync.
                    </p>
                  </div>
                </div>
              </m.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
          {step > 0 ? (
            <Button
              data-testid="onboarding-back-btn"
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => goStep(step - 1)}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Button>
          ) : (
            <span className="text-[11px] text-[var(--text-muted)]">
              Changes save automatically
            </span>
          )}

          {step < TOTAL_STEPS - 1 ? (
            <Button
              data-testid="onboarding-next-btn"
              type="button"
              variant="primary"
              size="sm"
              onClick={() => goStep(step + 1)}
            >
              Next
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button
              data-testid="onboarding-start-btn"
              type="button"
              variant="primary"
              size="sm"
              onClick={handleLaunch}
            >
              <Rocket className="h-3.5 w-3.5" />
              Start Solace
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
