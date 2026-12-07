import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { Drawer } from "vaul";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Coins,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CategoryColorId, DisplayCurrency } from "@/types/life-os";
import {
  CATEGORY_COLOR_PALETTE,
  getPaletteColorHex,
} from "@/lib/categories";
import { IOS_SPRING } from "@/lib/motion";
import { ThemeMode, useLifeOS } from "@/context/LifeOSContext";
import { isCloudSyncConfigured } from "@/services/sync";
import {
  getRateForCurrency,
  isZeroDecimalCurrency,
  MAX_ACTIVE_CURRENCIES,
  WORLD_CURRENCY_OPTIONS,
} from "@/services/currency";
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

type DrawerView = "profile" | "settings";

interface CloudSyncModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenTutorial?: () => void;
}

export function CloudSyncModal({
  open,
  onOpenChange,
  onOpenTutorial,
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
    resetToSampleData,
    clearAllData,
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
  const [confirmReset, setConfirmReset] = useState(false);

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
    setConfirmReset(false);
    setEditingCatId(null);
    setNewCatName("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleToggleCurrency = (code: DisplayCurrency) => {
    const res = toggleActiveCurrency(code);
    if (!res.ok) {
      if (res.reason === "max-four") {
        toast(`Up to ${MAX_ACTIVE_CURRENCIES} currencies can be active at once`);
      } else if (res.reason === "min-one") {
        toast("Keep at least 1 active currency");
      }
    }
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
        ? "Saved — auto-sync active."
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
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `life-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup downloaded");
  };

  const handleResetSample = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetToSampleData();
    setConfirmReset(false);
    toast.success("Sample data loaded");
    onOpenChange(false);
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
          className="liquid-glass fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-[min(92vw,400px)] flex-col rounded-r-3xl border-y-0 border-l-0 focus:outline-none"
        >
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
                Manage your profile, categories, currencies, sync, and theme.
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
                <motion.div
                  key="drawer-view-profile"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="space-y-3"
                >
                  {/* Minimal Profile Card + Quick Edit */}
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
                          editingProfile ? "Done editing profile" : "Edit profile"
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
                        <motion.div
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
                                placeholder="Indie maker & builder"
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
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>

                  {/* Clean iOS-Style Settings Navigation Row */}
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    transition={IOS_SPRING}
                    onClick={() => setDrawerView("settings")}
                    data-testid="drawer-open-settings"
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-left transition-colors hover:bg-[var(--bg-subtle)]/70 focus:outline-none cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent)]">
                        <Settings className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          Settings
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-muted)]">
                          Categories, currencies, sync, and backup
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  </motion.button>
                </motion.div>
              ) : (
                <motion.div
                  key="drawer-view-settings"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="space-y-4"
                >
                  {/* 1. Categories & Colors */}
                  <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-[var(--accent)]" />
                        <span className="text-xs font-semibold">Categories</span>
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

                  {/* 2. Active Currencies (Max 4) & Daily Rates */}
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

                    <div className="grid grid-cols-3 gap-1.5">
                      {WORLD_CURRENCY_OPTIONS.map((opt) => {
                        const selected = data.activeCurrencies.includes(
                          opt.code
                        );
                        return (
                          <motion.button
                            key={opt.code}
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            transition={IOS_SPRING}
                            aria-pressed={selected}
                            aria-label={`${opt.code} (${opt.name})`}
                            onClick={() => handleToggleCurrency(opt.code)}
                            className={cn(
                              "flex items-center justify-between gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer",
                              selected
                                ? "border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)] font-semibold"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                            )}
                          >
                            <span className="truncate tabular-nums">
                              {opt.code} {opt.symbol}
                            </span>
                            {selected ? (
                              <Check className="h-3 w-3 shrink-0" />
                            ) : null}
                          </motion.button>
                        );
                      })}
                    </div>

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
                                min={zeroDec ? 10 : 0.05}
                                step={zeroDec ? 10 : 0.01}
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

                  {/* 3. Google Cloud Sync */}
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
                          : isCloudSyncConfigured(cloudConfig)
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

                  {/* 4. Flow Tutorial & Data/Backup */}
                  <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Tutorial & Data
                    </p>
                    <div className="flex flex-wrap gap-2">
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
                        variant="outline"
                        size="sm"
                        onClick={handleExportJson}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Backup
                      </Button>
                      <Button
                        variant={confirmReset ? "default" : "outline"}
                        size="sm"
                        onClick={handleResetSample}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {confirmReset ? "Confirm Load Sample" : "Load Sample Data"}
                      </Button>
                      <Button
                        variant={confirmClear ? "destructive" : "outline"}
                        size="sm"
                        onClick={handleClearAll}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {confirmClear ? "Confirm Clear All" : "Clear Workspace"}
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Pinned Compact Light | Dark Theme Footer */}
          <div className="border-t border-[var(--border-subtle)] px-5 py-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Palette className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Theme</span>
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
