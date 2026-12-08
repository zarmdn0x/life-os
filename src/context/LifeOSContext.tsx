import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { arrayMove } from "@dnd-kit/sortable";
import { toast } from "sonner";
import {
  BackupReminderFrequency,
  BrainDumpItem,
  CareerRole,
  CareerWin,
  CategoryColorId,
  CategoryItem,
  CloudSyncConfig,
  ContentItem,
  ContentStage,
  DevlogEntry,
  DisplayCurrency,
  EmploymentStatus,
  ExchangeRatesState,
  Expense,
  JobOpportunity,
  LifeOSData,
  Project,
  QuickLink,
  SalaryLog,
  SaleRecord,
  SprintGoalState,
  TabId,
  Task,
  TimeBlock,
  UserProfile,
  VibeExperiment,
  VibeMilestone,
  VibeStage,
  WinEntry,
  WorkDeliverable,
} from "@/types/life-os";
import { createEmptyData, createSampleData } from "@/data/sampleData";
import {
  DEFAULT_SPRINT_LABELS,
  getStarterPresetById,
  SAMPLE_ID_PREFIX,
  StarterPresetId,
} from "@/data/presets";
import { DEFAULT_CATEGORIES } from "@/lib/categories";
import {
  checkLocalStorageAvailable,
  downloadBackupFile,
} from "@/lib/backup";
import { DATA_STORAGE_KEY, THEME_STORAGE_KEY } from "@/lib/constants";
import { createId, getTodayIso, offsetDaysIso } from "@/lib/utils";
import {
  convertAnyToUsd,
  DEFAULT_ACTIVE_CURRENCIES,
  fetchLiveRates,
  isValidCurrency,
  isZeroDecimalCurrency,
  loadCachedRates,
  MAX_ACTIVE_CURRENCIES,
  normalizeActiveCurrencies,
  saveCachedRates,
  shouldAutoFetchRates,
} from "@/services/currency";
import {
  SyncResponse,
  isCloudSyncConfigured,
  loadCloudConfig,
  parseUpdatedAtMs,
  pullFromCloud,
  saveCloudConfig,
  syncNow,
} from "@/services/sync";

const AUTO_SYNC_DEBOUNCE_MS = 3000;

export type CloudSyncStatus =
  | "unconfigured"
  | "idle"
  | "pending"
  | "syncing"
  | "synced"
  | "error";

export type ThemeMode = "sunny" | "lively-dark";
export const THEME_ORDER: ThemeMode[] = ["sunny", "lively-dark"];
export const THEME_LABELS: Record<ThemeMode, string> = {
  sunny: "Sunny",
  "lively-dark": "Lively Dark",
};

function insertAt<T>(items: T[], item: T, index?: number): T[] {
  if (index === undefined || index < 0 || index > items.length) {
    return [item, ...items];
  }
  const copy = [...items];
  copy.splice(index, 0, item);
  return copy;
}

interface LifeOSContextValue {
  data: LifeOSData;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  cycleTheme: () => ThemeMode;
  toggleTheme: () => void;

  // Global modal triggers
  quickAddTaskOpen: boolean;
  setQuickAddTaskOpen: (open: boolean) => void;

  // Global toggles & settings
  updateProfile: (patch: Partial<UserProfile>) => void;
  addCategory: (name: string, color: CategoryColorId) => CategoryItem | null;
  updateCategory: (
    id: string,
    patch: Partial<Omit<CategoryItem, "id">>
  ) => void;
  deleteCategory: (id: string) => { item: CategoryItem; index: number } | null;
  restoreCategory: (item: CategoryItem, index?: number) => void;
  setLowEnergyMode: (enabled: boolean) => void;
  setEmploymentStatus: (status: EmploymentStatus) => void;
  toggleActiveCurrency: (currency: DisplayCurrency) => {
    ok: boolean;
    reason?: "min-one" | "max-four";
    next: DisplayCurrency[];
  };
  setActiveCurrencies: (currencies: DisplayCurrency[]) => void;
  setDisplayCurrency: (currency: DisplayCurrency) => void;
  exchangeRates: ExchangeRatesState;
  isRefreshingRates: boolean;
  refreshExchangeRates: (force?: boolean) => Promise<{ ok: boolean; message: string }>;
  setManualExchangeRate: (
    currency: Exclude<DisplayCurrency, "USD">,
    rate: number
  ) => void;
  setIdrExchangeRate: (rate: number) => void;
  setMonthlyBudgetUsd: (budget: number) => void;

  // Tasks
  addTask: (task: Omit<Task, "id" | "completed" | "createdAt">) => void;
  toggleTask: (id: string) => boolean;
  deleteTask: (id: string) => { item: Task; index: number } | null;
  restoreTask: (item: Task, index?: number) => void;
  reorderTasks: (activeId: string, overId: string) => void;

  // Time Blocks
  addTimeBlock: (block: Omit<TimeBlock, "id">) => void;
  updateTimeBlock: (id: string, patch: Partial<Omit<TimeBlock, "id">>) => void;
  deleteTimeBlock: (id: string) => { item: TimeBlock; index: number } | null;
  restoreTimeBlock: (item: TimeBlock, index?: number) => void;
  reorderTimeBlocks: (activeId: string, overId: string) => void;

  // Real Work / Jobs & Employed Career Workspace
  addJob: (job: Omit<JobOpportunity, "id" | "updatedAt">) => void;
  updateJob: (id: string, patch: Partial<Omit<JobOpportunity, "id">>) => void;
  deleteJob: (id: string) => { item: JobOpportunity; index: number } | null;
  restoreJob: (item: JobOpportunity, index?: number) => void;
  updateCareerRole: (patch: Partial<CareerRole>) => void;
  addWorkDeliverable: (
    item: Omit<WorkDeliverable, "id" | "completed" | "createdAt">
  ) => void;
  toggleWorkDeliverable: (id: string) => boolean;
  deleteWorkDeliverable: (
    id: string
  ) => { item: WorkDeliverable; index: number } | null;
  restoreWorkDeliverable: (item: WorkDeliverable, index?: number) => void;
  addCareerWin: (text: string, date?: string) => void;
  deleteCareerWin: (id: string) => { item: CareerWin; index: number } | null;
  restoreCareerWin: (item: CareerWin, index?: number) => void;
  logMonthlySalary: (month?: string) => {
    ok: boolean;
    log?: SalaryLog;
    reason?: "invalid-amount" | "already-logged";
  };
  deleteSalaryLog: (id: string) => { item: SalaryLog; index: number } | null;
  restoreSalaryLog: (item: SalaryLog, index?: number) => void;

  // Sprint, Content Bank, Brain Dump, Wins
  updateSprint: (patch: Partial<SprintGoalState>) => void;
  addContentItem: (item: Omit<ContentItem, "id" | "updatedAt">) => void;
  updateContentItem: (id: string, patch: Partial<Omit<ContentItem, "id">>) => void;
  deleteContentItem: (id: string) => { item: ContentItem; index: number } | null;
  restoreContentItem: (item: ContentItem, index?: number) => void;
  addBrainDump: (text: string) => void;
  deleteBrainDump: (id: string) => { item: BrainDumpItem; index: number } | null;
  restoreBrainDump: (item: BrainDumpItem, index?: number) => void;
  convertDumpToTask: (id: string) => void;
  convertDumpToVibeLab: (id: string) => void;
  addWin: (text: string, date?: string) => void;
  deleteWin: (id: string) => { item: WinEntry; index: number } | null;
  restoreWin: (item: WinEntry, index?: number) => void;

  // Projects & Sales
  addProject: (project: Omit<Project, "id" | "sales">) => Project;
  updateProject: (id: string, patch: Partial<Omit<Project, "id" | "sales">>) => void;
  deleteProject: (id: string) => { item: Project; index: number } | null;
  restoreProject: (item: Project, index?: number) => void;
  addProjectSale: (projectId: string, sale: Omit<SaleRecord, "id">) => void;
  toggleSalePayout: (projectId: string, saleId: string) => void;
  deleteProjectSale: (
    projectId: string,
    saleId: string
  ) => { item: SaleRecord; index: number } | null;
  restoreProjectSale: (
    projectId: string,
    item: SaleRecord,
    index?: number
  ) => void;

  // Vibe Lab
  addVibeExperiment: (
    exp: Omit<VibeExperiment, "id" | "devlog" | "milestones">
  ) => void;
  updateVibeExperiment: (
    id: string,
    patch: Partial<Omit<VibeExperiment, "id" | "devlog" | "milestones">>
  ) => void;
  deleteVibeExperiment: (
    id: string
  ) => { item: VibeExperiment; index: number } | null;
  restoreVibeExperiment: (item: VibeExperiment, index?: number) => void;
  addVibeMilestone: (experimentId: string, title: string) => void;
  toggleVibeMilestone: (experimentId: string, milestoneId: string) => boolean;
  deleteVibeMilestone: (
    experimentId: string,
    milestoneId: string
  ) => { item: VibeMilestone; index: number } | null;
  restoreVibeMilestone: (
    experimentId: string,
    item: VibeMilestone,
    index?: number
  ) => void;
  addVibeDevlog: (experimentId: string, note: string, date?: string) => void;
  deleteVibeDevlog: (
    experimentId: string,
    logId: string
  ) => { item: DevlogEntry; index: number } | null;
  restoreVibeDevlog: (
    experimentId: string,
    item: DevlogEntry,
    index?: number
  ) => void;
  promoteVibeToProject: (experimentId: string) => Project | null;

  // Finance & Quick Links
  addExpense: (expense: Omit<Expense, "id">) => void;
  deleteExpense: (id: string) => { item: Expense; index: number } | null;
  restoreExpense: (item: Expense, index?: number) => void;
  addQuickLink: (link: Omit<QuickLink, "id">) => void;
  deleteQuickLink: (id: string) => { item: QuickLink; index: number } | null;
  restoreQuickLink: (item: QuickLink, index?: number) => void;

  // Reset / Sync / Backup / Presets
  storageUnavailable: boolean;
  hasSampleItems: boolean;
  resetToSampleData: () => void;
  clearAllData: () => void;
  replaceAllData: (next: LifeOSData) => void;
  exportBackup: () => void;
  restoreBackupData: (incoming: Partial<LifeOSData>) => void;
  setBackupReminder: (frequency: BackupReminderFrequency) => void;
  applyPresetStructure: (presetId: StarterPresetId) => void;
  loadPresetSampleData: (presetId: StarterPresetId) => void;
  clearSampleItems: () => number;

  // Cloud Sync
  cloudConfig: CloudSyncConfig;
  cloudSyncStatus: CloudSyncStatus;
  cloudSyncMessage?: string;
  updateCloudConfig: (patch: {
    webAppUrl: string;
    secretPin: string;
  }) => CloudSyncConfig;
  triggerManualSync: (override?: {
    webAppUrl: string;
    secretPin: string;
  }) => Promise<SyncResponse>;
}

const LifeOSContext = createContext<LifeOSContextValue | null>(null);

const VALID_VIBE_STAGES: VibeStage[] = [
  "Concept",
  "Prototype",
  "Playable",
  "Launch",
  "Monetize",
];

function normalizeVibeStage(stage: unknown): VibeStage {
  if (stage === "Playable/MVP") return "Playable";
  if (
    typeof stage === "string" &&
    VALID_VIBE_STAGES.includes(stage as VibeStage)
  ) {
    return stage as VibeStage;
  }
  return "Concept";
}

function normalizeVibeExperiment(exp: VibeExperiment): VibeExperiment {
  return {
    ...exp,
    stage: normalizeVibeStage(exp.stage),
    milestones: Array.isArray(exp.milestones) ? exp.milestones : [],
    devlog: Array.isArray(exp.devlog)
      ? exp.devlog.map((entry) => ({
          ...entry,
          stage: entry.stage ? normalizeVibeStage(entry.stage) : undefined,
        }))
      : [],
  };
}

const VALID_CONTENT_STAGES: ContentStage[] = [
  "Idea",
  "Draft",
  "Production",
  "Published",
];

function normalizeContentStage(stage: unknown): ContentStage {
  if (stage === "Script") return "Draft";
  if (stage === "Uploaded") return "Published";
  if (
    typeof stage === "string" &&
    VALID_CONTENT_STAGES.includes(stage as ContentStage)
  ) {
    return stage as ContentStage;
  }
  return "Idea";
}

function normalizeContentItem(item: ContentItem): ContentItem {
  return {
    ...item,
    contentType: item.contentType || "Video",
    stage: normalizeContentStage(item.stage),
  };
}

function migrateCategoriesAndItems(
  rawCategories: CategoryItem[],
  tasks: Task[],
  timeBlocks: TimeBlock[]
): { categories: CategoryItem[]; tasks: Task[]; timeBlocks: TimeBlock[] } {
  const hasRealWorkDefault = rawCategories.some(
    (c) => c.id === "cat_real_work" && c.name === "Real Work"
  );
  if (!hasRealWorkDefault) {
    return { categories: rawCategories, tasks, timeBlocks };
  }
  return {
    categories: rawCategories.map((c) =>
      c.id === "cat_real_work" && c.name === "Real Work"
        ? { ...c, name: "Career" }
        : c
    ),
    tasks: tasks.map((t) =>
      t.category === "Real Work" ? { ...t, category: "Career" } : t
    ),
    timeBlocks: timeBlocks.map((b) =>
      b.category === "Real Work" ? { ...b, category: "Career" } : b
    ),
  };
}

function normalizeBackupReminder(
  raw: unknown
): BackupReminderFrequency {
  if (raw === "off" || raw === "weekly" || raw === "monthly") {
    return raw;
  }
  return "weekly";
}

function normalizeIncomingData(
  parsed: Partial<LifeOSData> & { homeCurrency?: unknown }
): LifeOSData {
  const fallback = createEmptyData();
  const resolvedActiveCurrencies = normalizeActiveCurrencies(
    parsed.activeCurrencies,
    parsed.homeCurrency
  );
  const resolvedDisplayCurrency: DisplayCurrency =
    parsed.displayCurrency &&
    isValidCurrency(parsed.displayCurrency) &&
    resolvedActiveCurrencies.includes(parsed.displayCurrency)
      ? parsed.displayCurrency
      : resolvedActiveCurrencies[0];

  const baseCategories =
    Array.isArray(parsed.categories) && parsed.categories.length > 0
      ? parsed.categories
      : DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  const baseTasks = Array.isArray(parsed.tasks) ? parsed.tasks : fallback.tasks;
  const baseBlocks = Array.isArray(parsed.timeBlocks)
    ? parsed.timeBlocks
    : fallback.timeBlocks;
  const migrated = migrateCategoriesAndItems(
    baseCategories,
    baseTasks,
    baseBlocks
  );

  const rawSprint = parsed.sprint ?? ({} as Partial<SprintGoalState>);
  const normalizedSprint: SprintGoalState = {
    ...fallback.sprint,
    ...rawSprint,
    productsLabel:
      typeof rawSprint.productsLabel === "string" &&
      rawSprint.productsLabel.trim()
        ? rawSprint.productsLabel.trim()
        : DEFAULT_SPRINT_LABELS.productsLabel,
    videosLabel:
      typeof rawSprint.videosLabel === "string" &&
      rawSprint.videosLabel.trim()
        ? rawSprint.videosLabel.trim()
        : DEFAULT_SPRINT_LABELS.videosLabel,
    focusLabel:
      typeof rawSprint.focusLabel === "string" && rawSprint.focusLabel.trim()
        ? rawSprint.focusLabel.trim()
        : DEFAULT_SPRINT_LABELS.focusLabel,
  };

  return {
    ...fallback,
    ...parsed,
    version: typeof parsed.version === "number" ? parsed.version : 1,
    updatedAt:
      typeof parsed.updatedAt === "string" && parsed.updatedAt
        ? parsed.updatedAt
        : new Date().toISOString(),
    lastBackupAt:
      typeof parsed.lastBackupAt === "string" && parsed.lastBackupAt
        ? parsed.lastBackupAt
        : undefined,
    backupReminder: normalizeBackupReminder(parsed.backupReminder),
    activePresetId:
      typeof parsed.activePresetId === "string" && parsed.activePresetId
        ? parsed.activePresetId
        : undefined,
    activeCurrencies: resolvedActiveCurrencies,
    displayCurrency: resolvedDisplayCurrency,
    profile: { ...fallback.profile, ...(parsed.profile ?? {}) },
    categories: migrated.categories,
    sprint: normalizedSprint,
    tasks: migrated.tasks,
    timeBlocks: migrated.timeBlocks,
    jobs: Array.isArray(parsed.jobs) ? parsed.jobs : fallback.jobs,
    career: { ...fallback.career, ...(parsed.career ?? {}) },
    workDeliverables: Array.isArray(parsed.workDeliverables)
      ? parsed.workDeliverables
      : [],
    careerWins: Array.isArray(parsed.careerWins) ? parsed.careerWins : [],
    salaryLogs: Array.isArray(parsed.salaryLogs) ? parsed.salaryLogs : [],
    contentBank: Array.isArray(parsed.contentBank)
      ? parsed.contentBank.map(normalizeContentItem)
      : fallback.contentBank,
    brainDump: Array.isArray(parsed.brainDump)
      ? parsed.brainDump
      : fallback.brainDump,
    wins: Array.isArray(parsed.wins) ? parsed.wins : fallback.wins,
    projects: Array.isArray(parsed.projects)
      ? parsed.projects
      : fallback.projects,
    vibeLab: Array.isArray(parsed.vibeLab)
      ? parsed.vibeLab.map(normalizeVibeExperiment)
      : fallback.vibeLab,
    expenses: Array.isArray(parsed.expenses)
      ? parsed.expenses
      : fallback.expenses,
    quickLinks: Array.isArray(parsed.quickLinks)
      ? parsed.quickLinks
      : fallback.quickLinks,
  };
}

function loadInitialData(): LifeOSData {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) {
      const clean = createEmptyData();
      try {
        localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(clean));
      } catch {
        // ignore in private browsing
      }
      return clean;
    }
    const parsed = JSON.parse(raw) as Partial<LifeOSData> & {
      homeCurrency?: unknown;
    };
    return normalizeIncomingData(parsed);
  } catch {
    return createEmptyData();
  }
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "lively-dark" || saved === "dark") return "lively-dark";
    if (saved === "sunny" || saved === "light" || saved === "sunrise") {
      return "sunny";
    }
  } catch {
    // ignore
  }
  return "sunny";
}

function applyThemeToDocument(mode: ThemeMode) {
  const root = document.documentElement;
  root.dataset.theme = mode;
  root.classList.toggle("dark", mode === "lively-dark");
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute(
      "content",
      mode === "lively-dark" ? "#0B1120" : "#EDF4FC"
    );
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}

export function LifeOSProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<LifeOSData>(loadInitialData);
  const [storageUnavailable, setStorageUnavailable] = useState<boolean>(
    () => !checkLocalStorageAvailable()
  );
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [theme, setThemeState] = useState<ThemeMode>(loadInitialTheme);
  const [quickAddTaskOpen, setQuickAddTaskOpen] = useState(false);
  const [exchangeRates, setExchangeRates] = useState<ExchangeRatesState>(() =>
    loadCachedRates(loadInitialData().idrExchangeRate)
  );
  const [isRefreshingRates, setIsRefreshingRates] = useState(false);
  const [cloudConfig, setCloudConfig] = useState<CloudSyncConfig>(() =>
    loadCloudConfig()
  );
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>(() => {
    const initial = loadCloudConfig();
    if (!isCloudSyncConfigured(initial)) return "unconfigured";
    if (initial.lastStatus === "error") return "error";
    if (initial.lastStatus === "success" && initial.lastSyncedAt) {
      return "synced";
    }
    return "idle";
  });
  const [cloudSyncMessage, setCloudSyncMessage] = useState<string | undefined>(
    () => loadCloudConfig().lastMessage
  );
  const [themeWash, setThemeWash] = useState<{
    id: number;
    target: "light" | "dark";
  } | null>(null);
  const crossfadeTimeoutRef = useRef<number | null>(null);
  const washTimeoutRef = useRef<number | null>(null);
  const washIdRef = useRef(0);
  const viewTransitionIdRef = useRef(0);
  const latestDataRef = useRef<LifeOSData>(data);
  const latestCloudConfigRef = useRef<CloudSyncConfig>(cloudConfig);
  const lastSyncedUpdatedAtRef = useRef<string>(data.updatedAt);
  const syncDebounceTimeoutRef = useRef<number | null>(null);
  const syncInFlightRef = useRef(false);
  const queuedAutoPushRef = useRef(false);

  const storageDebounceRef = useRef<number | null>(null);
  const hasPendingStorageWriteRef = useRef(false);

  const flushDataToStorage = useCallback((snapshot: LifeOSData) => {
    try {
      localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(snapshot));
      hasPendingStorageWriteRef.current = false;
    } catch {
      setStorageUnavailable(true);
    }
  }, []);

  latestDataRef.current = data;
  latestCloudConfigRef.current = cloudConfig;

  useEffect(() => {
    return () => {
      if (crossfadeTimeoutRef.current !== null) {
        window.clearTimeout(crossfadeTimeoutRef.current);
      }
      if (washTimeoutRef.current !== null) {
        window.clearTimeout(washTimeoutRef.current);
      }
      if (storageDebounceRef.current !== null) {
        window.clearTimeout(storageDebounceRef.current);
        storageDebounceRef.current = null;
      }
      if (hasPendingStorageWriteRef.current) {
        flushDataToStorage(latestDataRef.current);
      }
    };
  }, [flushDataToStorage]);

  useEffect(() => {
    const flushIfPending = () => {
      if (!hasPendingStorageWriteRef.current) return;
      if (storageDebounceRef.current !== null) {
        window.clearTimeout(storageDebounceRef.current);
        storageDebounceRef.current = null;
      }
      flushDataToStorage(latestDataRef.current);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushIfPending();
      }
    };

    window.addEventListener("beforeunload", flushIfPending);
    window.addEventListener("pagehide", flushIfPending);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("beforeunload", flushIfPending);
      window.removeEventListener("pagehide", flushIfPending);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [flushDataToStorage]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.lowEnergy = data.lowEnergyMode ? "true" : "false";
  }, [data.lowEnergyMode]);

  // Persist data with a 300ms debounce so rapid typing/drags avoid synchronous JSON stringify thrashing
  const isInitialStorageRenderRef = useRef(true);
  useEffect(() => {
    if (isInitialStorageRenderRef.current) {
      isInitialStorageRenderRef.current = false;
      return;
    }
    hasPendingStorageWriteRef.current = true;
    if (storageDebounceRef.current !== null) {
      window.clearTimeout(storageDebounceRef.current);
    }
    storageDebounceRef.current = window.setTimeout(() => {
      storageDebounceRef.current = null;
      flushDataToStorage(data);
    }, 300);
  }, [data, flushDataToStorage]);

  // Sync theme attribute, dark class, and meta theme-color with document root
  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      if (next === theme) return;

      const targetWash: "light" | "dark" =
        next === "lively-dark" ? "dark" : "light";

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const docWithTransition = document as Document & {
        startViewTransition?: (callback: () => void) => {
          ready: Promise<void>;
          finished: Promise<void>;
        };
      };

      const scheduleWashCleanup = (washId: number) => {
        if (washTimeoutRef.current !== null) {
          window.clearTimeout(washTimeoutRef.current);
        }
        washTimeoutRef.current = window.setTimeout(() => {
          setThemeWash((curr) => (curr && curr.id === washId ? null : curr));
          washTimeoutRef.current = null;
        }, 520);
      };

      if (
        typeof docWithTransition.startViewTransition !== "function" ||
        prefersReducedMotion
      ) {
        if (!prefersReducedMotion) {
          document.documentElement.classList.add("theme-crossfade");
          if (crossfadeTimeoutRef.current !== null) {
            window.clearTimeout(crossfadeTimeoutRef.current);
          }
          crossfadeTimeoutRef.current = window.setTimeout(() => {
            document.documentElement.classList.remove("theme-crossfade");
            crossfadeTimeoutRef.current = null;
          }, 440);
          const washId = ++washIdRef.current;
          setThemeWash({ id: washId, target: targetWash });
          scheduleWashCleanup(washId);
        }
        applyThemeToDocument(next);
        setThemeState(next);
        return;
      }

      const transitionId = ++viewTransitionIdRef.current;
      const washId = ++washIdRef.current;
      document.documentElement.classList.add("theme-view-transitioning");

      try {
        const transition = docWithTransition.startViewTransition(() => {
          flushSync(() => {
            applyThemeToDocument(next);
            setThemeState(next);
            setThemeWash({ id: washId, target: targetWash });
          });
        });

        scheduleWashCleanup(washId);

        transition.finished
          .catch(() => {})
          .finally(() => {
            if (viewTransitionIdRef.current === transitionId) {
              document.documentElement.classList.remove(
                "theme-view-transitioning"
              );
              setThemeWash((curr) =>
                curr && curr.id === washId ? null : curr
              );
            }
          });
      } catch {
        document.documentElement.classList.remove("theme-view-transitioning");
        applyThemeToDocument(next);
        setThemeState(next);
      }
    },
    [theme]
  );

  const touchUpdate = useCallback(
    (updater: (prev: LifeOSData) => LifeOSData) => {
      setData((prev) => ({
        ...updater(prev),
        updatedAt: new Date().toISOString(),
      }));
    },
    []
  );

  const refreshExchangeRates = useCallback(
    async (
      force = false,
      silent = false
    ): Promise<{ ok: boolean; message: string }> => {
      if (!force && !shouldAutoFetchRates(exchangeRates)) {
        return { ok: true, message: "Daily rates already up to date." };
      }
      setIsRefreshingRates(true);
      const result = await fetchLiveRates();
      setIsRefreshingRates(false);

      if (result.ok && result.state) {
        setExchangeRates(result.state);
        const nextIdr = result.state.rates.IDR;
        if (typeof nextIdr === "number" && nextIdr > 0) {
          if (silent) {
            // Background daily FX fetch should not bump updatedAt or trigger a cloud push on load
            setData((prev) => ({
              ...prev,
              idrExchangeRate: nextIdr,
            }));
          } else {
            touchUpdate((prev) => ({
              ...prev,
              idrExchangeRate: nextIdr,
            }));
          }
        }
        return {
          ok: true,
          message: `Updated ${Object.keys(result.state.rates).length} live rates (${data.activeCurrencies.join(", ")})`,
        };
      }
      return {
        ok: false,
        message:
          result.error ?? "Unable to fetch live rates; using cached values.",
      };
    },
    [data.activeCurrencies, exchangeRates, touchUpdate]
  );

  // Auto-fetch daily exchange rates once per calendar day on mount
  useEffect(() => {
    if (shouldAutoFetchRates(exchangeRates)) {
      void refreshExchangeRates(true, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cycleTheme = useCallback((): ThemeMode => {
    const idx = THEME_ORDER.indexOf(theme);
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    setTheme(next);
    return next;
  }, [setTheme, theme]);

  const toggleTheme = useCallback(() => {
    cycleTheme();
  }, [cycleTheme]);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      touchUpdate((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
    },
    [touchUpdate]
  );

  const addCategory = useCallback(
    (name: string, color: CategoryColorId): CategoryItem | null => {
      const cleanName = name.trim();
      if (!cleanName) return null;
      const duplicate = data.categories.some(
        (c) => c.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) return null;
      const created: CategoryItem = {
        id: createId("cat"),
        name: cleanName,
        color,
      };
      touchUpdate((prev) => ({
        ...prev,
        categories: [...prev.categories, created],
      }));
      return created;
    },
    [data.categories, touchUpdate]
  );

  const updateCategory = useCallback(
    (id: string, patch: Partial<Omit<CategoryItem, "id">>) => {
      touchUpdate((prev) => {
        const existing = prev.categories.find((c) => c.id === id);
        if (!existing) return prev;
        const nextName =
          patch.name !== undefined ? patch.name.trim() || existing.name : existing.name;
        const nextColor = patch.color ?? existing.color;
        const nameChanged = nextName !== existing.name;

        return {
          ...prev,
          categories: prev.categories.map((cat) =>
            cat.id === id ? { ...cat, name: nextName, color: nextColor } : cat
          ),
          tasks: nameChanged
            ? prev.tasks.map((task) =>
                task.category === existing.name
                  ? { ...task, category: nextName }
                  : task
              )
            : prev.tasks,
          timeBlocks: nameChanged
            ? prev.timeBlocks.map((block) =>
                block.category === existing.name
                  ? { ...block, category: nextName }
                  : block
              )
            : prev.timeBlocks,
        };
      });
    },
    [touchUpdate]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      if (data.categories.length <= 1) return null;
      const index = data.categories.findIndex((c) => c.id === id);
      if (index === -1) return null;
      const item = data.categories[index];
      touchUpdate((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
      }));
      return { item, index };
    },
    [data.categories, touchUpdate]
  );

  const restoreCategory = useCallback(
    (item: CategoryItem, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        categories: insertAt(prev.categories, item, index),
      }));
    },
    [touchUpdate]
  );

  const setLowEnergyMode = useCallback(
    (enabled: boolean) => {
      touchUpdate((prev) => ({ ...prev, lowEnergyMode: enabled }));
    },
    [touchUpdate]
  );

  const setEmploymentStatus = useCallback(
    (status: EmploymentStatus) => {
      touchUpdate((prev) => ({ ...prev, employmentStatus: status }));
    },
    [touchUpdate]
  );

  const setActiveCurrencies = useCallback(
    (currencies: DisplayCurrency[]) => {
      const normalized = normalizeActiveCurrencies(currencies);
      touchUpdate((prev) => ({
        ...prev,
        activeCurrencies: normalized,
        displayCurrency: normalized.includes(prev.displayCurrency)
          ? prev.displayCurrency
          : normalized[0],
      }));
    },
    [touchUpdate]
  );

  const toggleActiveCurrency = useCallback(
    (currency: DisplayCurrency) => {
      const current =
        data.activeCurrencies.length > 0
          ? data.activeCurrencies
          : [...DEFAULT_ACTIVE_CURRENCIES];
      const exists = current.includes(currency);
      if (exists) {
        if (current.length <= 1) {
          return {
            ok: false,
            reason: "min-one" as const,
            next: current,
          };
        }
        const next = current.filter((c) => c !== currency);
        setActiveCurrencies(next);
        return { ok: true, next };
      }
      if (current.length >= MAX_ACTIVE_CURRENCIES) {
        return {
          ok: false,
          reason: "max-four" as const,
          next: current,
        };
      }
      const next = [...current, currency];
      setActiveCurrencies(next);
      return { ok: true, next };
    },
    [data.activeCurrencies, setActiveCurrencies]
  );

  const setDisplayCurrency = useCallback(
    (currency: DisplayCurrency) => {
      touchUpdate((prev) => ({ ...prev, displayCurrency: currency }));
    },
    [touchUpdate]
  );

  const setManualExchangeRate = useCallback(
    (currency: Exclude<DisplayCurrency, "USD">, rate: number) => {
      if (!Number.isFinite(rate) || rate <= 0) return;
      const cleanRate =
        isZeroDecimalCurrency(currency) && rate >= 10
          ? Math.round(rate)
          : rate < 0.01
            ? Number(rate.toFixed(6))
            : Number(rate.toFixed(4));
      setExchangeRates((prev) => {
        const next: ExchangeRatesState = {
          ...prev,
          rates: { ...prev.rates, [currency]: cleanRate },
          lastUpdatedAt: new Date().toISOString(),
          fetchedDateKey: getTodayIso(),
          source: "manual",
        };
        saveCachedRates(next);
        return next;
      });
      if (currency === "IDR") {
        touchUpdate((prev) => ({ ...prev, idrExchangeRate: cleanRate }));
      }
    },
    [touchUpdate]
  );

  const setIdrExchangeRate = useCallback(
    (rate: number) => {
      setManualExchangeRate("IDR", rate);
    },
    [setManualExchangeRate]
  );

  const setMonthlyBudgetUsd = useCallback(
    (budget: number) => {
      if (!Number.isFinite(budget) || budget < 0) return;
      touchUpdate((prev) => ({ ...prev, monthlyBudgetUsd: budget }));
    },
    [touchUpdate]
  );

  // Tasks
  const addTask = useCallback(
    (task: Omit<Task, "id" | "completed" | "createdAt">) => {
      const next: Task = {
        ...task,
        id: createId("tsk"),
        completed: false,
        createdAt: getTodayIso(),
      };
      touchUpdate((prev) => ({ ...prev, tasks: [next, ...prev.tasks] }));
    },
    [touchUpdate]
  );

  const toggleTask = useCallback(
    (id: string): boolean => {
      const target = data.tasks.find((t) => t.id === id);
      const nextCompleted = target ? !target.completed : false;
      touchUpdate((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === id ? { ...t, completed: !t.completed } : t
        ),
      }));
      return nextCompleted;
    },
    [data.tasks, touchUpdate]
  );

  const deleteTask = useCallback(
    (id: string) => {
      const index = data.tasks.findIndex((t) => t.id === id);
      if (index === -1) return null;
      const item = data.tasks[index];
      touchUpdate((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
      return { item, index };
    },
    [data.tasks, touchUpdate]
  );

  const restoreTask = useCallback(
    (item: Task, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        tasks: insertAt(prev.tasks, item, index),
      }));
    },
    [touchUpdate]
  );

  const reorderTasks = useCallback(
    (activeId: string, overId: string) => {
      if (activeId === overId) return;
      touchUpdate((prev) => {
        const oldIndex = prev.tasks.findIndex((t) => t.id === activeId);
        const newIndex = prev.tasks.findIndex((t) => t.id === overId);
        if (oldIndex === -1 || newIndex === -1) return prev;
        return {
          ...prev,
          tasks: arrayMove(prev.tasks, oldIndex, newIndex),
        };
      });
    },
    [touchUpdate]
  );

  // Time blocks
  const addTimeBlock = useCallback(
    (block: Omit<TimeBlock, "id">) => {
      const next: TimeBlock = { ...block, id: createId("blk") };
      touchUpdate((prev) => ({
        ...prev,
        timeBlocks: [...prev.timeBlocks, next].sort((a, b) =>
          a.startTime.localeCompare(b.startTime)
        ),
      }));
    },
    [touchUpdate]
  );

  const updateTimeBlock = useCallback(
    (id: string, patch: Partial<Omit<TimeBlock, "id">>) => {
      touchUpdate((prev) => ({
        ...prev,
        timeBlocks: prev.timeBlocks.map((b) =>
          b.id === id ? { ...b, ...patch } : b
        ),
      }));
    },
    [touchUpdate]
  );

  const deleteTimeBlock = useCallback(
    (id: string) => {
      const index = data.timeBlocks.findIndex((b) => b.id === id);
      if (index === -1) return null;
      const item = data.timeBlocks[index];
      touchUpdate((prev) => ({
        ...prev,
        timeBlocks: prev.timeBlocks.filter((b) => b.id !== id),
      }));
      return { item, index };
    },
    [data.timeBlocks, touchUpdate]
  );

  const restoreTimeBlock = useCallback(
    (item: TimeBlock, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        timeBlocks: insertAt(prev.timeBlocks, item, index),
      }));
    },
    [touchUpdate]
  );

  const reorderTimeBlocks = useCallback(
    (activeId: string, overId: string) => {
      if (activeId === overId) return;
      touchUpdate((prev) => {
        const oldIndex = prev.timeBlocks.findIndex((b) => b.id === activeId);
        const newIndex = prev.timeBlocks.findIndex((b) => b.id === overId);
        if (oldIndex === -1 || newIndex === -1) return prev;
        return {
          ...prev,
          timeBlocks: arrayMove(prev.timeBlocks, oldIndex, newIndex),
        };
      });
    },
    [touchUpdate]
  );

  // Jobs
  const addJob = useCallback(
    (job: Omit<JobOpportunity, "id" | "updatedAt">) => {
      const next: JobOpportunity = {
        ...job,
        id: createId("job"),
        updatedAt: getTodayIso(),
      };
      touchUpdate((prev) => ({ ...prev, jobs: [next, ...prev.jobs] }));
    },
    [touchUpdate]
  );

  const updateJob = useCallback(
    (id: string, patch: Partial<Omit<JobOpportunity, "id">>) => {
      touchUpdate((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) =>
          j.id === id ? { ...j, ...patch, updatedAt: getTodayIso() } : j
        ),
      }));
    },
    [touchUpdate]
  );

  const deleteJob = useCallback(
    (id: string) => {
      const index = data.jobs.findIndex((j) => j.id === id);
      if (index === -1) return null;
      const item = data.jobs[index];
      touchUpdate((prev) => ({
        ...prev,
        jobs: prev.jobs.filter((j) => j.id !== id),
      }));
      return { item, index };
    },
    [data.jobs, touchUpdate]
  );

  const restoreJob = useCallback(
    (item: JobOpportunity, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        jobs: insertAt(prev.jobs, item, index),
      }));
    },
    [touchUpdate]
  );

  // Career & Day-Job Workspace (Employed Mode)
  const updateCareerRole = useCallback(
    (patch: Partial<CareerRole>) => {
      touchUpdate((prev) => ({
        ...prev,
        career: { ...(prev.career ?? createEmptyData().career), ...patch },
      }));
    },
    [touchUpdate]
  );

  const addWorkDeliverable = useCallback(
    (item: Omit<WorkDeliverable, "id" | "completed" | "createdAt">) => {
      const clean = item.title.trim();
      if (!clean) return;
      const created: WorkDeliverable = {
        id: createId("wdl"),
        title: clean,
        dueDate: item.dueDate?.trim() || undefined,
        completed: false,
        createdAt: getTodayIso(),
      };
      touchUpdate((prev) => ({
        ...prev,
        workDeliverables: [created, ...(prev.workDeliverables ?? [])],
      }));
    },
    [touchUpdate]
  );

  const toggleWorkDeliverable = useCallback(
    (id: string) => {
      const list = data.workDeliverables ?? [];
      const target = list.find((d) => d.id === id);
      const becomingDone = Boolean(target && !target.completed);
      touchUpdate((prev) => ({
        ...prev,
        workDeliverables: (prev.workDeliverables ?? []).map((d) =>
          d.id === id ? { ...d, completed: !d.completed } : d
        ),
      }));
      return becomingDone;
    },
    [data.workDeliverables, touchUpdate]
  );

  const deleteWorkDeliverable = useCallback(
    (id: string) => {
      const list = data.workDeliverables ?? [];
      const index = list.findIndex((d) => d.id === id);
      if (index === -1) return null;
      const item = list[index];
      touchUpdate((prev) => ({
        ...prev,
        workDeliverables: (prev.workDeliverables ?? []).filter(
          (d) => d.id !== id
        ),
      }));
      return { item, index };
    },
    [data.workDeliverables, touchUpdate]
  );

  const restoreWorkDeliverable = useCallback(
    (item: WorkDeliverable, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        workDeliverables: insertAt(prev.workDeliverables ?? [], item, index),
      }));
    },
    [touchUpdate]
  );

  const addCareerWin = useCallback(
    (text: string, date?: string) => {
      const clean = text.trim();
      if (!clean) return;
      const entry: CareerWin = {
        id: createId("cwn"),
        text: clean,
        date: date || getTodayIso(),
      };
      touchUpdate((prev) => ({
        ...prev,
        careerWins: [entry, ...(prev.careerWins ?? [])],
      }));
    },
    [touchUpdate]
  );

  const deleteCareerWin = useCallback(
    (id: string) => {
      const list = data.careerWins ?? [];
      const index = list.findIndex((w) => w.id === id);
      if (index === -1) return null;
      const item = list[index];
      touchUpdate((prev) => ({
        ...prev,
        careerWins: (prev.careerWins ?? []).filter((w) => w.id !== id),
      }));
      return { item, index };
    },
    [data.careerWins, touchUpdate]
  );

  const restoreCareerWin = useCallback(
    (item: CareerWin, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        careerWins: insertAt(prev.careerWins ?? [], item, index),
      }));
    },
    [touchUpdate]
  );

  const logMonthlySalary = useCallback(
    (month?: string) => {
      const role = data.career ?? createEmptyData().career;
      if (!Number.isFinite(role.monthlySalaryAmount) || role.monthlySalaryAmount <= 0) {
        return { ok: false as const, reason: "invalid-amount" as const };
      }
      const targetMonth = month || getTodayIso().slice(0, 7);
      const existingLogs = data.salaryLogs ?? [];
      if (existingLogs.some((s) => s.month === targetMonth)) {
        return { ok: false as const, reason: "already-logged" as const };
      }
      const amountUsd = Number(
        convertAnyToUsd(
          role.monthlySalaryAmount,
          role.salaryCurrency,
          exchangeRates.rates
        ).toFixed(2)
      );
      const created: SalaryLog = {
        id: createId("sal_pay"),
        month: targetMonth,
        company: role.company.trim() || "Day Job",
        amountUsd,
        originalCurrency: role.salaryCurrency,
        originalAmount: role.monthlySalaryAmount,
        loggedAt: getTodayIso(),
      };
      touchUpdate((prev) => ({
        ...prev,
        salaryLogs: [created, ...(prev.salaryLogs ?? [])],
      }));
      return { ok: true as const, log: created };
    },
    [data.career, data.salaryLogs, exchangeRates.rates, touchUpdate]
  );

  const deleteSalaryLog = useCallback(
    (id: string) => {
      const list = data.salaryLogs ?? [];
      const index = list.findIndex((s) => s.id === id);
      if (index === -1) return null;
      const item = list[index];
      touchUpdate((prev) => ({
        ...prev,
        salaryLogs: (prev.salaryLogs ?? []).filter((s) => s.id !== id),
      }));
      return { item, index };
    },
    [data.salaryLogs, touchUpdate]
  );

  const restoreSalaryLog = useCallback(
    (item: SalaryLog, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        salaryLogs: insertAt(prev.salaryLogs ?? [], item, index),
      }));
    },
    [touchUpdate]
  );

  // Sprint & Content Bank & Brain Dump & Wins
  const updateSprint = useCallback(
    (patch: Partial<SprintGoalState>) => {
      touchUpdate((prev) => ({
        ...prev,
        sprint: { ...prev.sprint, ...patch },
      }));
    },
    [touchUpdate]
  );

  const addContentItem = useCallback(
    (item: Omit<ContentItem, "id" | "updatedAt">) => {
      const next: ContentItem = {
        ...item,
        id: createId("cnt"),
        updatedAt: getTodayIso(),
      };
      touchUpdate((prev) => ({
        ...prev,
        contentBank: [next, ...prev.contentBank],
      }));
    },
    [touchUpdate]
  );

  const updateContentItem = useCallback(
    (id: string, patch: Partial<Omit<ContentItem, "id">>) => {
      touchUpdate((prev) => ({
        ...prev,
        contentBank: prev.contentBank.map((c) =>
          c.id === id ? { ...c, ...patch, updatedAt: getTodayIso() } : c
        ),
      }));
    },
    [touchUpdate]
  );

  const deleteContentItem = useCallback(
    (id: string) => {
      const index = data.contentBank.findIndex((c) => c.id === id);
      if (index === -1) return null;
      const item = data.contentBank[index];
      touchUpdate((prev) => ({
        ...prev,
        contentBank: prev.contentBank.filter((c) => c.id !== id),
      }));
      return { item, index };
    },
    [data.contentBank, touchUpdate]
  );

  const restoreContentItem = useCallback(
    (item: ContentItem, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        contentBank: insertAt(prev.contentBank, item, index),
      }));
    },
    [touchUpdate]
  );

  const addBrainDump = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const item: BrainDumpItem = {
        id: createId("dmp"),
        text: clean,
        createdAt: getTodayIso(),
      };
      touchUpdate((prev) => ({
        ...prev,
        brainDump: [item, ...prev.brainDump],
      }));
    },
    [touchUpdate]
  );

  const deleteBrainDump = useCallback(
    (id: string) => {
      const index = data.brainDump.findIndex((d) => d.id === id);
      if (index === -1) return null;
      const item = data.brainDump[index];
      touchUpdate((prev) => ({
        ...prev,
        brainDump: prev.brainDump.filter((d) => d.id !== id),
      }));
      return { item, index };
    },
    [data.brainDump, touchUpdate]
  );

  const restoreBrainDump = useCallback(
    (item: BrainDumpItem, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        brainDump: insertAt(prev.brainDump, item, index),
      }));
    },
    [touchUpdate]
  );

  const convertDumpToTask = useCallback(
    (id: string) => {
      touchUpdate((prev) => {
        const target = prev.brainDump.find((d) => d.id === id);
        if (!target) return prev;
        const task: Task = {
          id: createId("tsk"),
          title: target.text,
          category: prev.categories[0]?.name ?? "Work",
          tag: "Sprint",
          completed: false,
          createdAt: getTodayIso(),
        };
        return {
          ...prev,
          tasks: [task, ...prev.tasks],
          brainDump: prev.brainDump.filter((d) => d.id !== id),
        };
      });
    },
    [touchUpdate]
  );

  const convertDumpToVibeLab = useCallback(
    (id: string) => {
      touchUpdate((prev) => {
        const target = prev.brainDump.find((d) => d.id === id);
        if (!target) return prev;
        const exp: VibeExperiment = {
          id: createId("vib"),
          name: target.text,
          type: "Web App",
          stage: "Concept",
          summary: "Captured from Sprint Brain Dump.",
          milestones: [],
          devlog: [
            {
              id: createId("log"),
              date: getTodayIso(),
              stage: "Concept",
              note: "Initial concept promoted from Brain Dump inbox.",
            },
          ],
        };
        return {
          ...prev,
          vibeLab: [exp, ...prev.vibeLab],
          brainDump: prev.brainDump.filter((d) => d.id !== id),
        };
      });
    },
    [touchUpdate]
  );

  const addWin = useCallback(
    (text: string, date?: string) => {
      const clean = text.trim();
      if (!clean) return;
      const entry: WinEntry = {
        id: createId("win"),
        text: clean,
        date: date || getTodayIso(),
      };
      touchUpdate((prev) => ({ ...prev, wins: [entry, ...prev.wins] }));
    },
    [touchUpdate]
  );

  const deleteWin = useCallback(
    (id: string) => {
      const index = data.wins.findIndex((w) => w.id === id);
      if (index === -1) return null;
      const item = data.wins[index];
      touchUpdate((prev) => ({
        ...prev,
        wins: prev.wins.filter((w) => w.id !== id),
      }));
      return { item, index };
    },
    [data.wins, touchUpdate]
  );

  const restoreWin = useCallback(
    (item: WinEntry, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        wins: insertAt(prev.wins, item, index),
      }));
    },
    [touchUpdate]
  );

  // Projects & Sales
  const addProject = useCallback(
    (project: Omit<Project, "id" | "sales">): Project => {
      const created: Project = {
        ...project,
        id: createId("prj"),
        sales: [],
      };
      touchUpdate((prev) => ({
        ...prev,
        projects: [created, ...prev.projects],
      }));
      return created;
    },
    [touchUpdate]
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<Omit<Project, "id" | "sales">>) => {
      touchUpdate((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === id ? { ...p, ...patch } : p
        ),
      }));
    },
    [touchUpdate]
  );

  const deleteProject = useCallback(
    (id: string) => {
      const index = data.projects.findIndex((p) => p.id === id);
      if (index === -1) return null;
      const item = data.projects[index];
      touchUpdate((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      }));
      return { item, index };
    },
    [data.projects, touchUpdate]
  );

  const restoreProject = useCallback(
    (item: Project, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        projects: insertAt(prev.projects, item, index),
      }));
    },
    [touchUpdate]
  );

  const addProjectSale = useCallback(
    (projectId: string, sale: Omit<SaleRecord, "id">) => {
      const created: SaleRecord = { ...sale, id: createId("sal") };
      touchUpdate((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, sales: [created, ...p.sales] } : p
        ),
      }));
    },
    [touchUpdate]
  );

  const toggleSalePayout = useCallback(
    (projectId: string, saleId: string) => {
      touchUpdate((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            sales: p.sales.map((s) => {
              if (s.id !== saleId) return s;
              const nextStatus =
                s.payoutStatus === "Paid Out"
                  ? "Platform Balance"
                  : "Paid Out";
              return {
                ...s,
                payoutStatus: nextStatus,
                payoutDate:
                  nextStatus === "Paid Out"
                    ? s.payoutDate || getTodayIso()
                    : undefined,
              };
            }),
          };
        }),
      }));
    },
    [touchUpdate]
  );

  const deleteProjectSale = useCallback(
    (projectId: string, saleId: string) => {
      const proj = data.projects.find((p) => p.id === projectId);
      if (!proj) return null;
      const index = proj.sales.findIndex((s) => s.id === saleId);
      if (index === -1) return null;
      const item = proj.sales[index];
      touchUpdate((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? { ...p, sales: p.sales.filter((s) => s.id !== saleId) }
            : p
        ),
      }));
      return { item, index };
    },
    [data.projects, touchUpdate]
  );

  const restoreProjectSale = useCallback(
    (projectId: string, item: SaleRecord, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? { ...p, sales: insertAt(p.sales, item, index) }
            : p
        ),
      }));
    },
    [touchUpdate]
  );

  // Vibe Lab
  const addVibeExperiment = useCallback(
    (exp: Omit<VibeExperiment, "id" | "devlog" | "milestones">) => {
      const normalizedStage = normalizeVibeStage(exp.stage);
      const created: VibeExperiment = {
        ...exp,
        stage: normalizedStage,
        id: createId("vib"),
        milestones: [],
        devlog: [
          {
            id: createId("log"),
            date: getTodayIso(),
            stage: normalizedStage,
            note: "Experiment initialized in Lab.",
          },
        ],
      };
      touchUpdate((prev) => ({
        ...prev,
        vibeLab: [created, ...prev.vibeLab],
      }));
    },
    [touchUpdate]
  );

  const updateVibeExperiment = useCallback(
    (
      id: string,
      patch: Partial<Omit<VibeExperiment, "id" | "devlog" | "milestones">>
    ) => {
      touchUpdate((prev) => ({
        ...prev,
        vibeLab: prev.vibeLab.map((v) =>
          v.id === id ? { ...v, ...patch } : v
        ),
      }));
    },
    [touchUpdate]
  );

  const deleteVibeExperiment = useCallback(
    (id: string) => {
      const index = data.vibeLab.findIndex((v) => v.id === id);
      if (index === -1) return null;
      const item = data.vibeLab[index];
      touchUpdate((prev) => ({
        ...prev,
        vibeLab: prev.vibeLab.filter((v) => v.id !== id),
      }));
      return { item, index };
    },
    [data.vibeLab, touchUpdate]
  );

  const restoreVibeExperiment = useCallback(
    (item: VibeExperiment, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        vibeLab: insertAt(prev.vibeLab, item, index),
      }));
    },
    [touchUpdate]
  );

  const addVibeMilestone = useCallback(
    (experimentId: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      const created: VibeMilestone = {
        id: createId("vbm"),
        title: clean,
        completed: false,
      };
      touchUpdate((prev) => ({
        ...prev,
        vibeLab: prev.vibeLab.map((v) =>
          v.id === experimentId
            ? { ...v, milestones: [...(v.milestones ?? []), created] }
            : v
        ),
      }));
    },
    [touchUpdate]
  );

  const toggleVibeMilestone = useCallback(
    (experimentId: string, milestoneId: string) => {
      const exp = data.vibeLab.find((v) => v.id === experimentId);
      const target = exp?.milestones?.find((m) => m.id === milestoneId);
      const becomingDone = Boolean(target && !target.completed);
      touchUpdate((prev) => ({
        ...prev,
        vibeLab: prev.vibeLab.map((v) =>
          v.id === experimentId
            ? {
                ...v,
                milestones: (v.milestones ?? []).map((m) =>
                  m.id === milestoneId ? { ...m, completed: !m.completed } : m
                ),
              }
            : v
        ),
      }));
      return becomingDone;
    },
    [data.vibeLab, touchUpdate]
  );

  const deleteVibeMilestone = useCallback(
    (experimentId: string, milestoneId: string) => {
      const exp = data.vibeLab.find((v) => v.id === experimentId);
      if (!exp) return null;
      const list = exp.milestones ?? [];
      const index = list.findIndex((m) => m.id === milestoneId);
      if (index === -1) return null;
      const item = list[index];
      touchUpdate((prev) => ({
        ...prev,
        vibeLab: prev.vibeLab.map((v) =>
          v.id === experimentId
            ? {
                ...v,
                milestones: (v.milestones ?? []).filter(
                  (m) => m.id !== milestoneId
                ),
              }
            : v
        ),
      }));
      return { item, index };
    },
    [data.vibeLab, touchUpdate]
  );

  const restoreVibeMilestone = useCallback(
    (experimentId: string, item: VibeMilestone, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        vibeLab: prev.vibeLab.map((v) =>
          v.id === experimentId
            ? { ...v, milestones: insertAt(v.milestones ?? [], item, index) }
            : v
        ),
      }));
    },
    [touchUpdate]
  );

  const addVibeDevlog = useCallback(
    (experimentId: string, note: string, date?: string) => {
      const clean = note.trim();
      if (!clean) return;
      touchUpdate((prev) => ({
        ...prev,
        vibeLab: prev.vibeLab.map((v) =>
          v.id === experimentId
            ? {
                ...v,
                devlog: [
                  {
                    id: createId("log"),
                    date: date || getTodayIso(),
                    stage: v.stage,
                    note: clean,
                  },
                  ...v.devlog,
                ],
              }
            : v
        ),
      }));
    },
    [touchUpdate]
  );

  const deleteVibeDevlog = useCallback(
    (experimentId: string, logId: string) => {
      const exp = data.vibeLab.find((v) => v.id === experimentId);
      if (!exp) return null;
      const index = exp.devlog.findIndex((entry) => entry.id === logId);
      if (index === -1) return null;
      const item = exp.devlog[index];
      touchUpdate((prev) => ({
        ...prev,
        vibeLab: prev.vibeLab.map((v) =>
          v.id === experimentId
            ? { ...v, devlog: v.devlog.filter((entry) => entry.id !== logId) }
            : v
        ),
      }));
      return { item, index };
    },
    [data.vibeLab, touchUpdate]
  );

  const restoreVibeDevlog = useCallback(
    (experimentId: string, item: DevlogEntry, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        vibeLab: prev.vibeLab.map((v) =>
          v.id === experimentId
            ? { ...v, devlog: insertAt(v.devlog, item, index) }
            : v
        ),
      }));
    },
    [touchUpdate]
  );

  const promoteVibeToProject = useCallback(
    (experimentId: string): Project | null => {
      const exp = data.vibeLab.find((v) => v.id === experimentId);
      if (!exp) return null;

      const projectStatus =
        exp.stage === "Monetize" || exp.stage === "Launch"
          ? "Live"
          : exp.stage === "Playable"
            ? "Test"
            : "Build";

      const promoted: Project = {
        id: createId("prj"),
        name: exp.name,
        category: "Digital Product",
        platform: "Direct",
        priceUsd: 15,
        status: projectStatus,
        startDate: getTodayIso(),
        targetDate: offsetDaysIso(14),
        liveDate: projectStatus === "Live" ? getTodayIso() : undefined,
        notes: `Promoted from Lab (${exp.type}). ${exp.summary}`,
        sales: [],
      };

      touchUpdate((prev) => ({
        ...prev,
        projects: [promoted, ...prev.projects],
        vibeLab: prev.vibeLab.map((v) =>
          v.id === experimentId
            ? { ...v, promotedProjectId: promoted.id }
            : v
        ),
      }));

      return promoted;
    },
    [data.vibeLab, touchUpdate]
  );

  // Finance & Quick Links
  const addExpense = useCallback(
    (expense: Omit<Expense, "id">) => {
      const created: Expense = { ...expense, id: createId("exp") };
      touchUpdate((prev) => ({
        ...prev,
        expenses: [created, ...prev.expenses],
      }));
    },
    [touchUpdate]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      const index = data.expenses.findIndex((e) => e.id === id);
      if (index === -1) return null;
      const item = data.expenses[index];
      touchUpdate((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));
      return { item, index };
    },
    [data.expenses, touchUpdate]
  );

  const restoreExpense = useCallback(
    (item: Expense, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        expenses: insertAt(prev.expenses, item, index),
      }));
    },
    [touchUpdate]
  );

  const addQuickLink = useCallback(
    (link: Omit<QuickLink, "id">) => {
      const created: QuickLink = { ...link, id: createId("lnk") };
      touchUpdate((prev) => ({
        ...prev,
        quickLinks: [...prev.quickLinks, created],
      }));
    },
    [touchUpdate]
  );

  const deleteQuickLink = useCallback(
    (id: string) => {
      const index = data.quickLinks.findIndex((l) => l.id === id);
      if (index === -1) return null;
      const item = data.quickLinks[index];
      touchUpdate((prev) => ({
        ...prev,
        quickLinks: prev.quickLinks.filter((l) => l.id !== id),
      }));
      return { item, index };
    },
    [data.quickLinks, touchUpdate]
  );

  const restoreQuickLink = useCallback(
    (item: QuickLink, index?: number) => {
      touchUpdate((prev) => ({
        ...prev,
        quickLinks: insertAt(prev.quickLinks, item, index),
      }));
    },
    [touchUpdate]
  );

  const hasSampleItems = useMemo(() => {
    const hasPrefixed = (items: { id: string }[]) =>
      items.some((item) => item.id.startsWith(SAMPLE_ID_PREFIX));
    return (
      hasPrefixed(data.tasks) ||
      hasPrefixed(data.timeBlocks) ||
      hasPrefixed(data.jobs) ||
      hasPrefixed(data.workDeliverables ?? []) ||
      hasPrefixed(data.careerWins ?? []) ||
      hasPrefixed(data.salaryLogs ?? []) ||
      hasPrefixed(data.contentBank) ||
      hasPrefixed(data.brainDump) ||
      hasPrefixed(data.wins) ||
      hasPrefixed(data.projects) ||
      hasPrefixed(data.vibeLab) ||
      hasPrefixed(data.expenses)
    );
  }, [data]);

  const resetToSampleData = useCallback(() => {
    setData(createSampleData());
  }, []);

  const clearAllData = useCallback(() => {
    setData(createEmptyData());
  }, []);

  const replaceAllData = useCallback((next: LifeOSData) => {
    setData(normalizeIncomingData(next));
  }, []);

  const exportBackup = useCallback(() => {
    const nowIso = new Date().toISOString();
    const snapshot: LifeOSData = {
      ...latestDataRef.current,
      lastBackupAt: nowIso,
    };
    setData(snapshot);
    flushDataToStorage(snapshot);
    downloadBackupFile(snapshot);
  }, [flushDataToStorage]);

  const restoreBackupData = useCallback(
    (incoming: Partial<LifeOSData>) => {
      const normalized = normalizeIncomingData({
        ...incoming,
        updatedAt: new Date().toISOString(),
      });
      if (storageDebounceRef.current !== null) {
        window.clearTimeout(storageDebounceRef.current);
        storageDebounceRef.current = null;
      }
      flushDataToStorage(normalized);
      setData(normalized);
    },
    [flushDataToStorage]
  );

  const setBackupReminder = useCallback(
    (frequency: BackupReminderFrequency) => {
      touchUpdate((prev) => ({
        ...prev,
        backupReminder: frequency,
      }));
    },
    [touchUpdate]
  );

  const applyPresetStructure = useCallback(
    (presetId: StarterPresetId) => {
      const preset = getStarterPresetById(presetId);
      if (!preset) return;
      touchUpdate((prev) => ({
        ...prev,
        activePresetId: preset.id,
        categories: preset.categories.map((c) => ({ ...c })),
        sprint: {
          ...prev.sprint,
          sprintName: preset.sprintDefaults.sprintName,
          productsLabel: preset.sprintDefaults.productsLabel,
          videosLabel: preset.sprintDefaults.videosLabel,
          focusLabel: preset.sprintDefaults.focusLabel,
        },
        quickLinks: preset.quickLinks.map((l) => ({ ...l })),
      }));
    },
    [touchUpdate]
  );

  const loadPresetSampleData = useCallback(
    (presetId: StarterPresetId) => {
      const preset = getStarterPresetById(presetId);
      if (!preset) return;
      const built = createSampleData(presetId);
      const next: LifeOSData = {
        ...built,
        updatedAt: new Date().toISOString(),
        profile: latestDataRef.current.profile,
        activeCurrencies: latestDataRef.current.activeCurrencies,
        displayCurrency: latestDataRef.current.displayCurrency,
        idrExchangeRate: latestDataRef.current.idrExchangeRate,
        lowEnergyMode: latestDataRef.current.lowEnergyMode,
        lastBackupAt: latestDataRef.current.lastBackupAt,
        backupReminder: latestDataRef.current.backupReminder ?? "weekly",
      };
      flushDataToStorage(next);
      setData(next);
    },
    [flushDataToStorage]
  );

  const clearSampleItems = useCallback((): number => {
    const prev = latestDataRef.current;
    const isSample = (item: { id: string }) =>
      item.id.startsWith(SAMPLE_ID_PREFIX);

    const countRemoved =
      prev.tasks.filter(isSample).length +
      prev.timeBlocks.filter(isSample).length +
      prev.jobs.filter(isSample).length +
      (prev.workDeliverables ?? []).filter(isSample).length +
      (prev.careerWins ?? []).filter(isSample).length +
      (prev.salaryLogs ?? []).filter(isSample).length +
      prev.contentBank.filter(isSample).length +
      prev.brainDump.filter(isSample).length +
      prev.wins.filter(isSample).length +
      prev.projects.filter(isSample).length +
      prev.vibeLab.filter(isSample).length +
      prev.expenses.filter(isSample).length;

    const activePreset = prev.activePresetId
      ? getStarterPresetById(prev.activePresetId)
      : undefined;
    const presetSampleCareer = activePreset?.buildSample().career;
    const shouldClearCareer =
      Boolean(presetSampleCareer?.company) &&
      prev.career.company === presetSampleCareer?.company &&
      prev.career.title === presetSampleCareer?.title;

    touchUpdate((curr) => ({
      ...curr,
      tasks: curr.tasks.filter((item) => !isSample(item)),
      timeBlocks: curr.timeBlocks.filter((item) => !isSample(item)),
      jobs: curr.jobs.filter((item) => !isSample(item)),
      workDeliverables: (curr.workDeliverables ?? []).filter(
        (item) => !isSample(item)
      ),
      careerWins: (curr.careerWins ?? []).filter((item) => !isSample(item)),
      salaryLogs: (curr.salaryLogs ?? []).filter((item) => !isSample(item)),
      contentBank: curr.contentBank.filter((item) => !isSample(item)),
      brainDump: curr.brainDump.filter((item) => !isSample(item)),
      wins: curr.wins.filter((item) => !isSample(item)),
      projects: curr.projects
        .filter((item) => !isSample(item))
        .map((p) => ({
          ...p,
          sales: p.sales.filter((s) => !isSample(s)),
        })),
      vibeLab: curr.vibeLab.filter((item) => !isSample(item)),
      expenses: curr.expenses.filter((item) => !isSample(item)),
      career: shouldClearCareer
        ? createEmptyData().career
        : curr.career,
      sprint:
        countRemoved > 0
          ? {
              ...curr.sprint,
              productsShipped: 0,
              videosUploaded: 0,
              focusHours: 0,
            }
          : curr.sprint,
    }));

    return countRemoved;
  }, [touchUpdate]);

  const persistCloudResult = useCallback(
    (base: CloudSyncConfig, patch: Partial<CloudSyncConfig>): CloudSyncConfig => {
      const next: CloudSyncConfig = { ...base, ...patch };
      saveCloudConfig(next);
      latestCloudConfigRef.current = next;
      setCloudConfig(next);
      return next;
    },
    []
  );

  const applyRemoteData = useCallback(
    (remote: LifeOSData) => {
      // Mark remote timestamp as synced before replacing state so debounced auto-push does not echo it back
      lastSyncedUpdatedAtRef.current = remote.updatedAt;
      replaceAllData(remote);
    },
    [replaceAllData]
  );

  const runBackgroundPush = useCallback(async () => {
    const cfg = latestCloudConfigRef.current;
    if (!isCloudSyncConfigured(cfg)) {
      setCloudSyncStatus("unconfigured");
      return;
    }

    const snapshot = latestDataRef.current;
    if (snapshot.updatedAt === lastSyncedUpdatedAtRef.current) {
      setCloudSyncStatus("synced");
      return;
    }

    if (syncInFlightRef.current) {
      queuedAutoPushRef.current = true;
      return;
    }

    syncInFlightRef.current = true;
    setCloudSyncStatus("syncing");
    let pushSucceeded = false;

    try {
      const res = await syncNow(cfg, snapshot);
      if (res.ok) {
        pushSucceeded = true;
        if (res.remoteData) {
          applyRemoteData(res.remoteData);
        } else {
          lastSyncedUpdatedAtRef.current = snapshot.updatedAt;
        }
        const syncedAt = res.syncedAt ?? new Date().toISOString();
        persistCloudResult(latestCloudConfigRef.current, {
          lastSyncedAt: syncedAt,
          lastStatus: "success",
          lastMessage: res.message,
        });
        setCloudSyncStatus("synced");
        setCloudSyncMessage(res.message);
      } else {
        persistCloudResult(latestCloudConfigRef.current, {
          lastStatus: "error",
          lastMessage: res.message,
        });
        setCloudSyncStatus("error");
        setCloudSyncMessage(res.message);
        toast.error("Auto-sync failed", { description: res.message });
      }
    } finally {
      syncInFlightRef.current = false;
      if (queuedAutoPushRef.current) {
        queuedAutoPushRef.current = false;
        void runBackgroundPush();
      } else if (
        pushSucceeded &&
        latestDataRef.current.updatedAt !== lastSyncedUpdatedAtRef.current &&
        syncDebounceTimeoutRef.current !== null
      ) {
        setCloudSyncStatus("pending");
      }
    }
  }, [applyRemoteData, persistCloudResult]);

  // 1. Auto-Pull on App Load when Web App URL + PIN are configured
  useEffect(() => {
    const cfg = latestCloudConfigRef.current;
    if (!isCloudSyncConfigured(cfg)) {
      return;
    }

    let cancelled = false;
    syncInFlightRef.current = true;
    setCloudSyncStatus("syncing");

    void (async () => {
      try {
        const res = await pullFromCloud(cfg);
        if (cancelled) return;

        if (res.ok && res.remoteData) {
          const remoteTs = parseUpdatedAtMs(res.remoteData.updatedAt);
          const localTs = parseUpdatedAtMs(latestDataRef.current.updatedAt);
          const syncedAt = res.syncedAt ?? new Date().toISOString();

          if (remoteTs > localTs) {
            applyRemoteData(res.remoteData);
            const msg = "Synced newer state from cloud.";
            persistCloudResult(latestCloudConfigRef.current, {
              lastSyncedAt: syncedAt,
              lastStatus: "success",
              lastMessage: msg,
            });
            setCloudSyncStatus("synced");
            setCloudSyncMessage(msg);
          } else {
            const msg = "Cloud state up to date.";
            persistCloudResult(latestCloudConfigRef.current, {
              lastSyncedAt: syncedAt,
              lastStatus: "success",
              lastMessage: msg,
            });
            setCloudSyncStatus("synced");
            setCloudSyncMessage(msg);
          }
        } else if (!res.ok) {
          if (/no saved (?:life os|solace) state/i.test(res.message)) {
            setCloudSyncStatus("idle");
            setCloudSyncMessage(res.message);
          } else {
            persistCloudResult(latestCloudConfigRef.current, {
              lastStatus: "error",
              lastMessage: res.message,
            });
            setCloudSyncStatus("error");
            setCloudSyncMessage(res.message);
            toast.error("Cloud sync failed", { description: res.message });
          }
        }
      } finally {
        syncInFlightRef.current = false;
        if (!cancelled && queuedAutoPushRef.current) {
          queuedAutoPushRef.current = false;
          void runBackgroundPush();
        }
      }
    })();

    return () => {
      cancelled = true;
      syncInFlightRef.current = false;
    };
  }, [applyRemoteData, persistCloudResult, runBackgroundPush]);

  // 2. Debounced Auto-Push (3s inactivity) whenever Life OS state changes
  useEffect(() => {
    if (syncDebounceTimeoutRef.current !== null) {
      window.clearTimeout(syncDebounceTimeoutRef.current);
      syncDebounceTimeoutRef.current = null;
    }

    if (!isCloudSyncConfigured(cloudConfig)) {
      setCloudSyncStatus("unconfigured");
      return;
    }

    if (data.updatedAt === lastSyncedUpdatedAtRef.current) {
      return;
    }

    if (!syncInFlightRef.current) {
      setCloudSyncStatus("pending");
    }

    syncDebounceTimeoutRef.current = window.setTimeout(() => {
      syncDebounceTimeoutRef.current = null;
      void runBackgroundPush();
    }, AUTO_SYNC_DEBOUNCE_MS);

    return () => {
      if (syncDebounceTimeoutRef.current !== null) {
        window.clearTimeout(syncDebounceTimeoutRef.current);
        syncDebounceTimeoutRef.current = null;
      }
    };
  }, [
    data.updatedAt,
    cloudConfig.webAppUrl,
    cloudConfig.secretPin,
    runBackgroundPush,
  ]);

  const updateCloudConfig = useCallback(
    (patch: { webAppUrl: string; secretPin: string }): CloudSyncConfig => {
      const cleanUrl = patch.webAppUrl.trim();
      const cleanPin = patch.secretPin.trim();
      const current = latestCloudConfigRef.current;
      const urlChanged = cleanUrl !== current.webAppUrl;
      const next: CloudSyncConfig = {
        ...current,
        webAppUrl: cleanUrl,
        secretPin: cleanPin,
        lastSyncedAt: urlChanged ? undefined : current.lastSyncedAt,
        lastStatus: "idle",
        lastMessage: undefined,
      };
      saveCloudConfig(next);
      latestCloudConfigRef.current = next;
      setCloudConfig(next);
      setCloudSyncMessage(undefined);
      setCloudSyncStatus(isCloudSyncConfigured(next) ? "idle" : "unconfigured");
      return next;
    },
    []
  );

  const triggerManualSync = useCallback(
    async (override?: {
      webAppUrl: string;
      secretPin: string;
    }): Promise<SyncResponse> => {
      if (syncDebounceTimeoutRef.current !== null) {
        window.clearTimeout(syncDebounceTimeoutRef.current);
        syncDebounceTimeoutRef.current = null;
      }
      queuedAutoPushRef.current = false;

      const base = override
        ? {
            ...latestCloudConfigRef.current,
            webAppUrl: override.webAppUrl.trim(),
            secretPin: override.secretPin.trim(),
          }
        : latestCloudConfigRef.current;

      if (override) {
        saveCloudConfig(base);
        latestCloudConfigRef.current = base;
        setCloudConfig(base);
      }

      syncInFlightRef.current = true;
      setCloudSyncStatus("syncing");
      const snapshot = latestDataRef.current;

      try {
        const res = await syncNow(base, snapshot);
        if (res.ok) {
          if (res.remoteData) {
            applyRemoteData(res.remoteData);
          } else {
            lastSyncedUpdatedAtRef.current = snapshot.updatedAt;
          }
          const syncedAt = res.syncedAt ?? new Date().toISOString();
          persistCloudResult(latestCloudConfigRef.current, {
            lastSyncedAt: syncedAt,
            lastStatus: "success",
            lastMessage: res.message,
          });
          setCloudSyncStatus("synced");
          setCloudSyncMessage(res.message);
        } else {
          persistCloudResult(latestCloudConfigRef.current, {
            lastStatus: "error",
            lastMessage: res.message,
          });
          setCloudSyncStatus(
            isCloudSyncConfigured(base) ? "error" : "unconfigured"
          );
          setCloudSyncMessage(res.message);
        }
        return res;
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [applyRemoteData, persistCloudResult]
  );

  const value = useMemo<LifeOSContextValue>(
    () => ({
      data,
      activeTab,
      setActiveTab,
      theme,
      setTheme,
      cycleTheme,
      toggleTheme,
      quickAddTaskOpen,
      setQuickAddTaskOpen,
      updateProfile,
      addCategory,
      updateCategory,
      deleteCategory,
      restoreCategory,
      setLowEnergyMode,
      setEmploymentStatus,
      toggleActiveCurrency,
      setActiveCurrencies,
      setDisplayCurrency,
      exchangeRates,
      isRefreshingRates,
      refreshExchangeRates,
      setManualExchangeRate,
      setIdrExchangeRate,
      setMonthlyBudgetUsd,
      addTask,
      toggleTask,
      deleteTask,
      restoreTask,
      reorderTasks,
      addTimeBlock,
      updateTimeBlock,
      deleteTimeBlock,
      restoreTimeBlock,
      reorderTimeBlocks,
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
      addProject,
      updateProject,
      deleteProject,
      restoreProject,
      addProjectSale,
      toggleSalePayout,
      deleteProjectSale,
      restoreProjectSale,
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
      addExpense,
      deleteExpense,
      restoreExpense,
      addQuickLink,
      deleteQuickLink,
      restoreQuickLink,
      storageUnavailable,
      hasSampleItems,
      resetToSampleData,
      clearAllData,
      replaceAllData,
      exportBackup,
      restoreBackupData,
      setBackupReminder,
      applyPresetStructure,
      loadPresetSampleData,
      clearSampleItems,
      cloudConfig,
      cloudSyncStatus,
      cloudSyncMessage,
      updateCloudConfig,
      triggerManualSync,
    }),
    [
      data,
      activeTab,
      theme,
      setTheme,
      cycleTheme,
      toggleTheme,
      quickAddTaskOpen,
      updateProfile,
      addCategory,
      updateCategory,
      deleteCategory,
      restoreCategory,
      setLowEnergyMode,
      setEmploymentStatus,
      toggleActiveCurrency,
      setActiveCurrencies,
      setDisplayCurrency,
      exchangeRates,
      isRefreshingRates,
      refreshExchangeRates,
      setManualExchangeRate,
      setIdrExchangeRate,
      setMonthlyBudgetUsd,
      addTask,
      toggleTask,
      deleteTask,
      restoreTask,
      reorderTasks,
      addTimeBlock,
      updateTimeBlock,
      deleteTimeBlock,
      restoreTimeBlock,
      reorderTimeBlocks,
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
      addProject,
      updateProject,
      deleteProject,
      restoreProject,
      addProjectSale,
      toggleSalePayout,
      deleteProjectSale,
      restoreProjectSale,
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
      addExpense,
      deleteExpense,
      restoreExpense,
      addQuickLink,
      deleteQuickLink,
      restoreQuickLink,
      storageUnavailable,
      hasSampleItems,
      resetToSampleData,
      clearAllData,
      replaceAllData,
      exportBackup,
      restoreBackupData,
      setBackupReminder,
      applyPresetStructure,
      loadPresetSampleData,
      clearSampleItems,
      cloudConfig,
      cloudSyncStatus,
      cloudSyncMessage,
      updateCloudConfig,
      triggerManualSync,
    ]
  );

  return (
    <LifeOSContext.Provider value={value}>
      {children}
      {themeWash ? (
        <div
          key={themeWash.id}
          data-testid="theme-ambient-wash"
          data-target={themeWash.target}
          aria-hidden="true"
          onAnimationEnd={() =>
            setThemeWash((curr) =>
              curr && curr.id === themeWash.id ? null : curr
            )
          }
          className="theme-ambient-wash"
        />
      ) : null}
    </LifeOSContext.Provider>
  );
}

export function useLifeOS() {
  const ctx = useContext(LifeOSContext);
  if (!ctx) {
    throw new Error("useLifeOS must be used within LifeOSProvider");
  }
  return ctx;
}
