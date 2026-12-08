import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { toast } from "sonner";
import { Drawer } from "vaul";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Coins,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Flame,
  HardDrive,
  Keyboard,
  Layers,
  Loader2,
  Package,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Trophy,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  BackupReminderFrequency,
  CategoryColorId,
  DisplayCurrency,
  LifeOSData,
} from "@/types/life-os";
import {
  CATEGORY_COLOR_PALETTE,
  getPaletteColorHex,
} from "@/lib/categories";
import {
  formatRelativeBackupTime,
  formatStorageUsage,
  getSolaceStorageUsageKb,
  isBackupReminderDue,
  validateBackupJson,
} from "@/lib/backup";
import { SOLACE_VERSION } from "@/lib/constants";
import { computeStreakDays } from "@/lib/stats";
import { IOS_SPRING } from "@/lib/motion";
import { ThemeMode, useLifeOS } from "@/context/LifeOSContext";
import { isCloudSyncConfigured } from "@/services/sync";
import {
  getRateForCurrency,
  isZeroDecimalCurrency,
  MAX_ACTIVE_CURRENCIES,
} from "@/services/currency";
import { STARTER_PRESETS, StarterPresetId } from "@/data/presets";
import { CurrencyPicker } from "@/components/ui/currency-picker";
import { cn } from "@/lib/utils";

const THEME_PILLS: {
  id: ThemeMode;
  shortLabel: string;
  fullName: string;
  dot: string;
}[] = [
  {
    id: "sunny",
    shortLabel: "Light",
    fullName: "Sunny",
    dot: "#2563EB",
  },
  {
    id: "lively-dark",
    shortLabel: "Dark",
    fullName: "Lively Dark",
    dot: "#38BDF8",
  },
];

const REMINDER_OPTIONS: { id: BackupReminderFrequency; label: string }[] = [
  { id: "off", label: "Off" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
];

type DrawerView = "profile" | "settings";

interface PendingRestoreState {
  fileName: string;
  summary: string;
  payload: Partial<LifeOSData>;
}

interface CloudSyncModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenTutorial?: () => void;
  onOpenCommandMenu?: () => void;
}

export function CloudSyncModal({
  open,
  onOpenChange,
  onOpenTutorial,
  onOpenCommandMenu,
}: CloudSyncModalProps) {
  const {
    data,
    theme,
    setTheme,
    updateProfile,
    addCategory,
    updateCategory,
    deleteCategory,
    restoreCategory,
    toggleActiveCurrency,
    setDisplayCurrency,
    exchangeRates,
    isRefreshingRates,
    refreshExchangeRates,
    setManualExchangeRate,
    clearAllData,
    exportBackup,
    restoreBackupData,
    setBackupReminder,
    applyPresetStructure,
    loadPresetSampleData,
    clearSampleItems,
    hasSampleItems,
    cloudConfig,
    cloudSyncStatus,
    cloudSyncMessage,
    updateCloudConfig,
    triggerManualSync,
  } = useLifeOS();

  const [drawerView, setDrawerView] = useState<DrawerView>("profile");
  const [editingProfile, setEditingProfile] = useState(false);

  const [webAppUrl, setWebAppUrl] = useState("");
  const [secretPin, setSecretPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // Restore Backup (.json) state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingRestore, setPendingRestore] =
    useState<PendingRestoreState | null>(null);

  // Starter Presets state
  const [selectedPresetId, setSelectedPresetId] = useState<StarterPresetId>(
    () =>
      (STARTER_PRESETS.find((p) => p.id === data.activePresetId)?.id ??
        "indie-maker") as StarterPresetId
  );
  const [confirmLoadPresetSample, setConfirmLoadPresetSample] = useState(false);

  // Category management state
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState<CategoryColorId>("sky");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState("");
  const [editCatColor, setEditCatColor] = useState<CategoryColorId>("sky");

  useEffect(() => {
    if (!open) return;
    setDrawerView("profile");
    setEditingProfile(false);
    setWebAppUrl(cloudConfig.webAppUrl);
    setSecretPin(cloudConfig.secretPin);
    setStatusFeedback(null);
    setConfirmClear(false);
    setPendingRestore(null);
    setConfirmLoadPresetSample(false);
    setEditingCatId(null);
    setNewCatName("");
    if (data.activePresetId) {
      const found = STARTER_PRESETS.find((p) => p.id === data.activePresetId);
      if (found) setSelectedPresetId(found.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const isCloudConnected = isCloudSyncConfigured(cloudConfig);
  const reminderFrequency: BackupReminderFrequency =
    data.backupReminder ?? "weekly";
  const backupDue = isBackupReminderDue(
    data.lastBackupAt,
    reminderFrequency,
    isCloudConnected
  );
  const lastBackupLabel = formatRelativeBackupTime(data.lastBackupAt);

  // Personal Pulse metrics
  const streakDays = useMemo(
    () =>
      computeStreakDays(
        data.wins.map((w) => w.date),
        data.tasks.some((t) => t.completed)
      ),
    [data.wins, data.tasks]
  );

  const totalWins = data.wins.length + (data.careerWins?.length ?? 0);
  const liveProjects = useMemo(
    () => data.projects.filter((p) => p.status === "Live").length,
    [data.projects]
  );

  const storageUsageText = useMemo(() => {
    if (!open) return "0 KB / 5 MB";
    const kb = getSolaceStorageUsageKb(data);
    return formatStorageUsage(kb);
  }, [open, data]);

  const selectedPreset = useMemo(
    () =>
      STARTER_PRESETS.find((p) => p.id === selectedPresetId) ??
      STARTER_PRESETS[0],
    [selectedPresetId]
  );

  const handleToggleCurrency = (code: DisplayCurrency): boolean => {
    const res = toggleActiveCurrency(code);
    if (!res.ok) {
      if (res.reason === "max-four") {
        toast(`Up to ${MAX_ACTIVE_CURRENCIES} currencies can be active at once`);
      } else if (res.reason === "min-one") {
        toast("Keep at least 1 active currency");
      }
      return false;
    }
    return true;
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCatName.trim();
    if (!clean) return;
    const created = addCategory(clean, newCatColor);
    if (!created) {
      toast.error("Category name already exists");
      return;
    }
    setNewCatName("");
  };

  const handleSaveCategoryEdit = (id: string) => {
    const clean = editCatName.trim();
    if (!clean) return;
    const duplicate = data.categories.some(
      (c) => c.id !== id && c.name.toLowerCase() === clean.toLowerCase()
    );
    if (duplicate) {
      toast.error("Category name already exists");
      return;
    }
    updateCategory(id, { name: clean, color: editCatColor });
    setEditingCatId(null);
  };

  const handleDeleteCategory = (id: string) => {
    const removed = deleteCategory(id);
    if (!removed) return;
    if (editingCatId === id) setEditingCatId(null);
    toast(`Removed "${removed.item.name}"`, {
      action: {
        label: "Undo",
        onClick: () => restoreCategory(removed.item, removed.index),
      },
    });
  };

  const handleSaveConfig = () => {
    const saved = updateCloudConfig({
      webAppUrl,
      secretPin,
    });
    setStatusFeedback({
      type: "success",
      text: isCloudSyncConfigured(saved)
        ? "Saved. Auto-sync is on."
        : "Saved to this browser.",
    });
  };

  const handleSyncNow = async () => {
    setStatusFeedback(null);
    const res = await triggerManualSync({
      webAppUrl,
      secretPin,
    });

    if (res.ok) {
      setStatusFeedback({ type: "success", text: res.message });
      toast.success("Cloud backup complete", { description: res.message });
    } else {
      setStatusFeedback({ type: "error", text: res.message });
    }
  };

  const handleRefreshRates = async () => {
    const res = await refreshExchangeRates(true);
    if (res.ok) {
      toast.success("Exchange rates refreshed", { description: res.message });
    } else {
      toast("Using fallback rates", { description: res.message });
    }
  };

  const handleExportJson = () => {
    exportBackup();
    toast.success("Backup downloaded", {
      description: "Saved as solace-backup.json",
    });
  };

  const handleTriggerRestorePicker = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleBackupFileSelected = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const result = validateBackupJson(text);
      if (!result.ok) {
        setPendingRestore(null);
        toast.error("Invalid backup file", { description: result.error });
        return;
      }
      setPendingRestore({
        fileName: file.name,
        summary: result.summary,
        payload: result.data,
      });
    };
    reader.onerror = () => {
      setPendingRestore(null);
      toast.error("Could not read backup file", {
        description: "Please try selecting a valid .json backup.",
      });
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = () => {
    if (!pendingRestore) return;
    restoreBackupData(pendingRestore.payload);
    setPendingRestore(null);
    toast.success("Backup restored");
  };

  const handleApplyPresetStructure = () => {
    applyPresetStructure(selectedPreset.id);
    setConfirmLoadPresetSample(false);
    toast.success(`${selectedPreset.name} structure applied`, {
      description: "Categories, sprint labels, and quick links updated.",
    });
  };

  const handleLoadPresetSample = () => {
    if (!confirmLoadPresetSample) {
      setConfirmLoadPresetSample(true);
      return;
    }
    loadPresetSampleData(selectedPreset.id);
    setConfirmLoadPresetSample(false);
    toast.success(`${selectedPreset.name} sample data loaded`);
  };

  const handleClearSampleItems = () => {
    const removedCount = clearSampleItems();
    if (removedCount === 0) {
      toast("No sample items to clear", {
        description: "Your preset categories and links are untouched.",
      });
      return;
    }
    toast.success(`Cleared ${removedCount} sample items`, {
      description: "Your categories, sprint labels, and quick links were kept.",
    });
  };

  const handleClearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearAllData();
    setConfirmClear(false);
    toast("Workspace cleared");
    onOpenChange(false);
  };

  const initials = (() => {
    const parts = data.profile.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "ME";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  })();

  const editableNonUsd = data.activeCurrencies.filter(
    (c): c is Exclude<DisplayCurrency, "USD"> => c !== "USD"
  );

  const isMac =
    typeof navigator !== "undefined" &&
    /Mac|iPod|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);

  const renderPendingRestoreConfirm = () => {
    if (!pendingRestore) return null;
    return (
      <div
        data-testid="restore-confirm-box"
        className="space-y-2 rounded-xl border border-[var(--warm-soft-border)] bg-[var(--warm-soft-bg)] p-2.5"
      >
        <div className="space-y-0.5">
          <p className="truncate text-[11px] font-semibold text-[var(--text-primary)]">
            Overwrite workspace with {pendingRestore.fileName}?
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">
            {pendingRestore.summary}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="primary"
            className="h-7 flex-1 text-[11px]"
            data-testid="confirm-restore-btn"
            onClick={handleConfirmRestore}
          >
            <Check className="h-3 w-3" />
            Confirm Restore
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2.5 text-[11px]"
            onClick={() => setPendingRestore(null)}
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  };

  return (
    <Drawer.Root
      direction="left"
      shouldScaleBackground={false}
      open={open}
      onOpenChange={onOpenChange}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-[var(--overlay-bg)] md:backdrop-blur-[2px]" />
        <Drawer.Content
          onInteractOutside={(e) => {
            if (
              (e.target as HTMLElement | null)?.closest?.(
                "[data-sonner-toaster], [data-glass-select-portal]"
              )
            ) {
              e.preventDefault();
            }
          }}
          className="liquid-glass fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-[min(92vw,412px)] flex-col rounded-r-3xl border-y-0 border-l-0 focus:outline-none"
        >
          {/* Hidden JSON File Input for Restore Backup */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleBackupFileSelected}
            className="hidden"
            aria-label="Restore backup JSON file"
            data-testid="restore-backup-file-input"
          />

          {/* Drawer Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-4">
            <div className="flex min-w-0 items-center gap-2">
              {drawerView === "settings" ? (
                <button
                  type="button"
                  onClick={() => setDrawerView("profile")}
                  aria-label="Back to Profile"
                  className="-ml-1.5 rounded-xl p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] focus:outline-none cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : null}
              <Drawer.Title className="truncate text-sm font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                {drawerView === "settings" ? "Settings" : "Profile"}
              </Drawer.Title>
              <Drawer.Description className="sr-only">
                Manage your profile, personal pulse, backups, presets,
                categories, currencies, sync, and theme.
              </Drawer.Description>
            </div>
            <Drawer.Close
              aria-label="Close drawer"
              className="rounded-xl p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] focus:outline-none cursor-pointer"
            >
              <X className="h-4 w-4" />
            </Drawer.Close>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            <AnimatePresence mode="wait" initial={false}>
              {drawerView === "profile" ? (
                <m.div
                  key="drawer-view-profile"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="space-y-3"
                >
                  {/* 1. Profile Card */}
                  <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                    <div className="flex items-center gap-3">
                      {data.profile.avatarUrl ? (
                        <img
                          src={data.profile.avatarUrl}
                          alt="Profile"
                          className="h-12 w-12 shrink-0 rounded-full border border-[var(--accent-soft-border)] object-cover"
                        />
                      ) : (
                        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-sm font-semibold text-[var(--accent-soft-text)]">
                          {initials}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                          {data.profile.name || "Maker"}
                        </p>
                        <p className="truncate text-xs text-[var(--text-muted)]">
                          {data.profile.bio || "Add a short bio"}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant={editingProfile ? "primary" : "outline"}
                        size="sm"
                        onClick={() => setEditingProfile((v) => !v)}
                        aria-label={
                          editingProfile
                            ? "Done editing profile"
                            : "Edit profile"
                        }
                      >
                        {editingProfile ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Done
                          </>
                        ) : (
                          <>
                            <Pencil className="h-3 w-3" />
                            Edit
                          </>
                        )}
                      </Button>
                    </div>

                    <AnimatePresence initial={false}>
                      {editingProfile ? (
                        <m.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={IOS_SPRING}
                          className="overflow-hidden"
                        >
                          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                                Display Name
                              </label>
                              <Input
                                placeholder="Your name"
                                value={data.profile.name}
                                onChange={(e) =>
                                  updateProfile({ name: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                                Short Bio
                              </label>
                              <Input
                                placeholder="Designer, builder, or focused maker"
                                value={data.profile.bio}
                                onChange={(e) =>
                                  updateProfile({ bio: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                                Avatar Image URL (optional)
                              </label>
                              <Input
                                type="url"
                                placeholder="https://... (leave blank for initials)"
                                value={data.profile.avatarUrl ?? ""}
                                onChange={(e) =>
                                  updateProfile({
                                    avatarUrl:
                                      e.target.value.trim() || undefined,
                                  })
                                }
                              />
                            </div>
                          </div>
                        </m.div>
                      ) : null}
                    </AnimatePresence>
                  </div>

                  {/* 2. Personal Pulse Card */}
                  <div
                    data-testid="personal-pulse-card"
                    className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Activity className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          Personal Pulse
                        </span>
                      </div>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        Local snapshot
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                        <div className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--text-muted)]">
                          <Flame className="h-3 w-3 text-[var(--warm)]" />
                          Active Streak
                        </div>
                        <p className="mt-0.5 tabular-nums text-sm font-semibold text-[var(--text-primary)]">
                          {streakDays}d
                        </p>
                      </div>

                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                        <div className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--text-muted)]">
                          <Trophy className="h-3 w-3 text-[var(--warm)]" />
                          Total Wins
                        </div>
                        <p className="mt-0.5 tabular-nums text-sm font-semibold text-[var(--text-primary)]">
                          {totalWins}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                        <div className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--text-muted)]">
                          <Package className="h-3 w-3 text-[var(--accent)]" />
                          Live Projects
                        </div>
                        <p className="mt-0.5 tabular-nums text-sm font-semibold text-[var(--text-primary)]">
                          {liveProjects}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                        <div className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--text-muted)]">
                          <HardDrive className="h-3 w-3 text-[var(--accent)]" />
                          Local Storage
                        </div>
                        <p
                          data-testid="pulse-storage-usage"
                          className="mt-0.5 truncate tabular-nums text-xs font-semibold text-[var(--text-primary)]"
                        >
                          {storageUsageText}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 3. Data & Backup Card */}
                  <div
                    data-testid="data-backup-card"
                    className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          Data & Backup
                        </span>
                      </div>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                          isCloudConnected
                            ? "border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                        )}
                      >
                        {isCloudConnected ? (
                          <>
                            <Cloud className="h-2.5 w-2.5" />
                            Cloud Sync
                          </>
                        ) : (
                          "Local"
                        )}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {lastBackupLabel}
                      </p>
                      {backupDue ? (
                        <div
                          data-testid="backup-reminder-indicator"
                          className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--warm-soft-text)]"
                        >
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rounded-full bg-amber-500"
                          />
                          <span>
                            {data.lastBackupAt
                              ? reminderFrequency === "monthly"
                                ? "Monthly backup due"
                                : "Weekly backup due"
                              : "Backup recommended"}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={handleExportJson}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Backup
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={handleTriggerRestorePicker}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Restore
                      </Button>
                    </div>

                    {renderPendingRestoreConfirm()}
                  </div>

                  {/* 4. Quick Utilities & Settings */}
                  <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] divide-y divide-[var(--border-subtle)]">
                    {onOpenCommandMenu ? (
                      <button
                        type="button"
                        data-testid="drawer-keyboard-shortcuts"
                        onClick={() => {
                          onOpenChange(false);
                          onOpenCommandMenu();
                        }}
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-subtle)]/70 focus:outline-none cursor-pointer"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                            <Keyboard className="h-3.5 w-3.5" />
                          </span>
                          <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                            Keyboard Shortcuts
                          </span>
                        </div>
                        <kbd className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[var(--text-muted)]">
                          {isMac ? "⌘K" : "Ctrl K"}
                        </kbd>
                      </button>
                    ) : null}

                    {onOpenTutorial ? (
                      <button
                        type="button"
                        data-testid="drawer-flow-tutorial"
                        onClick={() => {
                          onOpenChange(false);
                          onOpenTutorial();
                        }}
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-subtle)]/70 focus:outline-none cursor-pointer"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent)]">
                            <Sparkles className="h-3.5 w-3.5" />
                          </span>
                          <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                            Flow Tutorial
                          </span>
                        </div>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setDrawerView("settings")}
                      data-testid="drawer-open-settings"
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-subtle)]/70 focus:outline-none cursor-pointer"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent)]">
                          <Settings className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--text-primary)]">
                            Settings
                          </p>
                          <p className="truncate text-[10px] text-[var(--text-muted)]">
                            Presets, categories, currencies, sync & backup
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    </button>
                  </div>
                </m.div>
              ) : (
                <m.div
                  key="drawer-view-settings"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="space-y-4"
                >
                  {/* 1. Starter Presets (7 Universal Workspaces) */}
                  <div
                    data-testid="settings-starter-presets"
                    className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Layers className="h-4 w-4 text-[var(--accent)]" />
                        <span className="text-xs font-semibold">
                          Starter Presets
                        </span>
                      </div>
                      <Badge variant="outline">7 templates</Badge>
                    </div>

                    <div className="space-y-1.5">
                      {STARTER_PRESETS.map((preset) => {
                        const selected = preset.id === selectedPreset.id;
                        const isActivePreset =
                          data.activePresetId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setSelectedPresetId(preset.id);
                              setConfirmLoadPresetSample(false);
                            }}
                            className={cn(
                              "flex w-full items-start justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer",
                              selected
                                ? "border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]/70"
                            )}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                  {preset.name}
                                </span>
                                {isActivePreset ? (
                                  <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.2 text-[9px] font-semibold text-[var(--accent-ink)]">
                                    Active
                                  </span>
                                ) : null}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                {preset.categories.map((cat) => (
                                  <span
                                    key={cat.id}
                                    className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]"
                                  >
                                    <span
                                      className="h-1.5 w-1.5 rounded-full"
                                      style={{
                                        backgroundColor: getPaletteColorHex(
                                          cat.color
                                        ),
                                      }}
                                    />
                                    {cat.name}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Preview of selected preset Sprint labels & Quick Links */}
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-[10px] text-[var(--text-muted)] space-y-1">
                      <p>
                        <span className="font-semibold text-[var(--text-secondary)]">
                          Sprint counters:
                        </span>{" "}
                        {selectedPreset.sprintDefaults.productsLabel} ·{" "}
                        {selectedPreset.sprintDefaults.videosLabel} ·{" "}
                        {selectedPreset.sprintDefaults.focusLabel}
                      </p>
                      <p>
                        <span className="font-semibold text-[var(--text-secondary)]">
                          Quick links:
                        </span>{" "}
                        {selectedPreset.quickLinks
                          .map((l) => l.label)
                          .join(", ")}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-[11px]"
                        onClick={handleApplyPresetStructure}
                      >
                        Apply Structure Only
                      </Button>
                      <Button
                        type="button"
                        variant={
                          confirmLoadPresetSample ? "primary" : "outline"
                        }
                        size="sm"
                        className="h-8 text-[11px]"
                        onClick={handleLoadPresetSample}
                      >
                        <RotateCcw className="h-3 w-3" />
                        {confirmLoadPresetSample
                          ? "Confirm Overwrite"
                          : "Load Sample Data"}
                      </Button>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 w-full justify-center text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      onClick={handleClearSampleItems}
                    >
                      <Eraser className="h-3 w-3" />
                      Clear Sample Items
                      {hasSampleItems ? " (keep structure)" : ""}
                    </Button>
                  </div>

                  {/* 2. Categories & Colors */}
                  <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-[var(--accent)]" />
                        <span className="text-xs font-semibold">
                          Categories
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Tasks & schedule colors
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {data.categories.map((cat) => {
                        const isEditing = editingCatId === cat.id;
                        const dotHex = getPaletteColorHex(cat.color);
                        if (isEditing) {
                          return (
                            <div
                              key={cat.id}
                              className="space-y-2 rounded-xl border border-[var(--accent-soft-border)] bg-[var(--bg-surface)] p-2.5"
                            >
                              <div className="flex items-center gap-1.5">
                                <Input
                                  value={editCatName}
                                  onChange={(e) =>
                                    setEditCatName(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      handleSaveCategoryEdit(cat.id);
                                    } else if (e.key === "Escape") {
                                      setEditingCatId(null);
                                    }
                                  }}
                                  className="h-7 flex-1 text-xs"
                                  aria-label="Edit category name"
                                  autoFocus
                                />
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="default"
                                  className="h-7 w-7"
                                  aria-label="Save category"
                                  onClick={() => handleSaveCategoryEdit(cat.id)}
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7"
                                  aria-label="Cancel edit"
                                  onClick={() => setEditingCatId(null)}
                                >
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {CATEGORY_COLOR_PALETTE.map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    title={opt.label}
                                    aria-label={`Color ${opt.label}`}
                                    aria-pressed={editCatColor === opt.id}
                                    onClick={() => setEditCatColor(opt.id)}
                                    className={cn(
                                      "h-4.5 w-4.5 rounded-full transition-transform cursor-pointer",
                                      editCatColor === opt.id
                                        ? "scale-110 ring-2 ring-[var(--text-primary)] ring-offset-1 ring-offset-[var(--bg-surface)]"
                                        : "opacity-80 hover:opacity-100"
                                    )}
                                    style={{ backgroundColor: opt.hex }}
                                  />
                                ))}
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={cat.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: dotHex }}
                              />
                              <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                                {cat.name}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                aria-label={`Edit ${cat.name}`}
                                onClick={() => {
                                  setEditingCatId(cat.id);
                                  setEditCatName(cat.name);
                                  setEditCatColor(cat.color);
                                }}
                              >
                                <Pencil className="h-3 w-3 text-[var(--text-muted)]" />
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                disabled={data.categories.length <= 1}
                                aria-label={`Delete ${cat.name}`}
                                onClick={() => handleDeleteCategory(cat.id)}
                              >
                                <Trash2 className="h-3 w-3 text-[var(--text-muted)]" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <form
                      onSubmit={handleAddCategory}
                      className="space-y-2 border-t border-[var(--border-subtle)] pt-2.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <Input
                          placeholder="Add category (e.g. Health, Study)..."
                          value={newCatName}
                          onChange={(e) => setNewCatName(e.target.value)}
                          className="h-8 flex-1 text-xs"
                        />
                        <Button
                          type="submit"
                          size="sm"
                          variant="outline"
                          className="h-8 shrink-0 px-2.5 text-xs"
                          disabled={!newCatName.trim()}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </Button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {CATEGORY_COLOR_PALETTE.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              title={opt.label}
                              aria-label={`Pick ${opt.label}`}
                              aria-pressed={newCatColor === opt.id}
                              onClick={() => setNewCatColor(opt.id)}
                              className={cn(
                                "h-4.5 w-4.5 rounded-full transition-transform cursor-pointer",
                                newCatColor === opt.id
                                  ? "scale-110 ring-2 ring-[var(--text-primary)] ring-offset-1 ring-offset-[var(--bg-canvas)]"
                                  : "opacity-80 hover:opacity-100"
                              )}
                              style={{ backgroundColor: opt.hex }}
                            />
                          ))}
                        </div>
                        <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                          {
                            CATEGORY_COLOR_PALETTE.find(
                              (c) => c.id === newCatColor
                            )?.label
                          }
                        </span>
                      </div>
                    </form>
                  </div>

                  {/* 3. Active Currencies (Max 4) & Daily Rates */}
                  <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Coins className="h-4 w-4 text-[var(--accent)]" />
                        <span className="text-xs font-semibold">
                          Active Currencies
                        </span>
                        <Badge variant="outline" className="tabular-nums">
                          {data.activeCurrencies.length}/{MAX_ACTIVE_CURRENCIES}
                        </Badge>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRefreshRates}
                        disabled={isRefreshingRates}
                      >
                        <RefreshCw
                          className={cn(
                            "h-3 w-3",
                            isRefreshingRates && "animate-spin"
                          )}
                        />
                        Refresh Rate
                      </Button>
                    </div>

                    <CurrencyPicker
                      activeCurrencies={data.activeCurrencies}
                      rates={exchangeRates.rates}
                      onToggleCurrency={handleToggleCurrency}
                      surface="surface"
                      testIdPrefix="settings"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Display totals in
                      </span>
                      <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                        {data.activeCurrencies.map((cur) => (
                          <button
                            key={cur}
                            type="button"
                            onClick={() => setDisplayCurrency(cur)}
                            className={cn(
                              "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                              data.displayCurrency === cur
                                ? "bg-[var(--accent)] text-[var(--accent-ink)] font-semibold"
                                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            )}
                          >
                            {cur}
                          </button>
                        ))}
                      </div>
                    </div>

                    {editableNonUsd.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {editableNonUsd.map((cur) => {
                          const zeroDec = isZeroDecimalCurrency(cur);
                          const currentRate = getRateForCurrency(
                            cur,
                            exchangeRates.rates
                          );
                          return (
                            <div key={cur} className="space-y-1">
                              <label className="text-[10px] font-medium text-[var(--text-muted)]">
                                1 USD → {cur}
                              </label>
                              <Input
                                type="number"
                                min={zeroDec ? 1 : 0.0001}
                                step={zeroDec ? 1 : 0.01}
                                value={currentRate}
                                onChange={(e) =>
                                  setManualExchangeRate(
                                    cur,
                                    Number(e.target.value)
                                  )
                                }
                                className="h-8 tabular-nums text-[11px]"
                              />
                            </div>
                          );
                        })}
                      </div>
                    ) : null}

                    <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
                      <span>
                        {exchangeRates.lastUpdatedAt
                          ? `Updated: ${new Date(exchangeRates.lastUpdatedAt).toLocaleString()}`
                          : "Using offline rates."}
                      </span>
                      <Badge
                        variant={
                          exchangeRates.source === "live" ? "accent" : "outline"
                        }
                      >
                        {exchangeRates.source === "live"
                          ? "Live"
                          : exchangeRates.source === "manual"
                            ? "Manual"
                            : "Offline"}
                      </Badge>
                    </div>
                  </div>

                  {/* 4. Google Cloud Sync */}
                  <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Cloud className="h-4 w-4 text-[var(--accent)]" />
                        <span className="text-xs font-semibold">
                          Google Cloud Sync
                        </span>
                      </div>
                      <span
                        data-testid="cloud-sync-live-status"
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                          cloudSyncStatus === "synced" &&
                            "border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]",
                          cloudSyncStatus === "syncing" &&
                            "border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]",
                          cloudSyncStatus === "pending" &&
                            "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]",
                          cloudSyncStatus === "error" &&
                            "border-[var(--priority-soft-border)] bg-[var(--priority-soft-bg)] text-[var(--priority-soft-text)]",
                          (cloudSyncStatus === "idle" ||
                            cloudSyncStatus === "unconfigured") &&
                            "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                        )}
                      >
                        {cloudSyncStatus === "syncing" ? (
                          <>
                            <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            Syncing...
                          </>
                        ) : cloudSyncStatus === "pending" ? (
                          <>
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
                            Pending...
                          </>
                        ) : cloudSyncStatus === "synced" ? (
                          <>
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            Synced
                          </>
                        ) : cloudSyncStatus === "error" ? (
                          <>
                            <AlertCircle className="h-2.5 w-2.5" />
                            Sync failed
                          </>
                        ) : cloudSyncStatus === "idle" ? (
                          "Auto-sync on"
                        ) : (
                          "Not set"
                        )}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                        Apps Script Web App URL
                      </label>
                      <Input
                        placeholder="https://script.google.com/macros/s/.../exec"
                        value={webAppUrl}
                        onChange={(e) => setWebAppUrl(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                        Secret PIN
                      </label>
                      <div className="relative">
                        <Input
                          type={showPin ? "text" : "password"}
                          placeholder="Enter your script PIN"
                          value={secretPin}
                          onChange={(e) => setSecretPin(e.target.value)}
                          className="pr-9"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPin((s) => !s)}
                          aria-label={showPin ? "Hide PIN" : "Show PIN"}
                          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          {showPin ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {cloudConfig.lastSyncedAt
                          ? `Last synced: ${new Date(cloudConfig.lastSyncedAt).toLocaleString()}`
                          : isCloudConnected
                            ? "Auto-syncs 3s after changes"
                            : "Saved locally in this browser"}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleSaveConfig}
                        >
                          Save
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={handleSyncNow}
                          disabled={cloudSyncStatus === "syncing"}
                        >
                          {cloudSyncStatus === "syncing" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Cloud className="h-3.5 w-3.5" />
                          )}
                          Sync Now
                        </Button>
                      </div>
                    </div>

                    {statusFeedback ||
                    (cloudSyncStatus === "error" && cloudSyncMessage) ? (
                      <div
                        className={cn(
                          "flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px]",
                          (statusFeedback?.type ?? "error") === "success"
                            ? "border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]"
                            : "border-[var(--priority-soft-border)] bg-[var(--priority-soft-bg)] text-[var(--priority-soft-text)]"
                        )}
                      >
                        {(statusFeedback?.type ?? "error") === "success" ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>
                          {statusFeedback?.text ?? cloudSyncMessage}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  {/* 5. Backup Reminder & Local Data */}
                  <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4 text-[var(--accent)]" />
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          Backup & Data
                        </span>
                      </div>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {lastBackupLabel}
                      </span>
                    </div>

                    {/* Backup Reminder Frequency Selector */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                          Backup Reminder
                        </span>
                        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                          {REMINDER_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`backup-reminder-${opt.id}`}
                              onClick={() => setBackupReminder(opt.id)}
                              className={cn(
                                "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                                reminderFrequency === opt.id
                                  ? "bg-[var(--accent)] text-[var(--accent-ink)] font-semibold"
                                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                              )}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        Shows a quiet amber dot in your Profile drawer when a
                        local backup is due and Cloud Sync is off.
                      </p>
                    </div>

                    {/* Download & Restore Backup Side-by-Side */}
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={handleExportJson}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Backup
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        data-testid="settings-restore-backup-btn"
                        onClick={handleTriggerRestorePicker}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Restore Backup
                      </Button>
                    </div>

                    {renderPendingRestoreConfirm()}

                    <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                      {onOpenTutorial ? (
                        <Button
                          data-testid="settings-flow-tutorial-btn"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            onOpenChange(false);
                            onOpenTutorial();
                          }}
                        >
                          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                          Flow Tutorial
                        </Button>
                      ) : null}
                      <Button
                        variant={confirmClear ? "destructive" : "outline"}
                        size="sm"
                        onClick={handleClearAll}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {confirmClear
                          ? "Confirm Clear All"
                          : "Clear Workspace"}
                      </Button>
                    </div>
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </div>

          {/* Pinned Compact Light | Dark Theme Footer + Settings Version Badge */}
          <div className="border-t border-[var(--border-subtle)] px-5 py-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <Palette className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Theme</span>
              </div>
              {drawerView === "settings" ? (
                <span
                  data-testid="settings-version-badge"
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]"
                >
                  Solace v{SOLACE_VERSION}
                </span>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {THEME_PILLS.map((pill) => {
                const selected = theme === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => {
                      setTheme(pill.id);
                    }}
                    aria-label={pill.fullName}
                    aria-pressed={selected}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)] ring-1 ring-[var(--accent)]/40"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    )}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: pill.dot }}
                    />
                    <span className="truncate">{pill.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
