import React, { useMemo, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import {
  AlertTriangle,
  BatteryLow,
  Briefcase,
  Flame,
  FlaskConical,
  LayoutDashboard,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Wallet,
  X,
} from "lucide-react";
import { TabId } from "@/types/life-os";
import {
  ThemeMode,
  useLifeOS,
} from "@/context/LifeOSContext";
import { IOS_SPRING } from "@/lib/motion";
import { computeStreakDays } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { MobileGlassDock } from "@/components/layout/MobileGlassDock";
import { SolaceLogo } from "@/components/ui/solace-logo";

export interface NavItem {
  id: TabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  subtitle: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    shortLabel: "Dashboard",
    icon: LayoutDashboard,
    subtitle: "Today's schedule and tasks",
  },
  {
    id: "real-work",
    label: "Career",
    shortLabel: "Career",
    icon: Briefcase,
    subtitle: "Interviews, roles, and work duties",
  },
  {
    id: "sprint",
    label: "Sprint",
    shortLabel: "Sprint",
    icon: Flame,
    subtitle: "Track your week, content, and wins",
  },
  {
    id: "projects",
    label: "Projects",
    shortLabel: "Projects",
    icon: Package,
    subtitle: "Products, launch dates, and sales",
  },
  {
    id: "vibe-lab",
    label: "Lab",
    shortLabel: "Lab",
    icon: FlaskConical,
    subtitle: "Side builds and weekend ideas",
  },
  {
    id: "finance",
    label: "Finance",
    shortLabel: "Finance",
    icon: Wallet,
    subtitle: "Revenue, budget, and quick links",
  },
];

// Symmetrical 5-item mobile bottom bar: Work | Sprint | [Dashboard] | Projects | Lab
const MOBILE_NAV_ORDER: TabId[] = [
  "real-work",
  "sprint",
  "dashboard",
  "projects",
  "vibe-lab",
];

const MOBILE_ITEMS = MOBILE_NAV_ORDER.map(
  (id) => NAV_ITEMS.find((item) => item.id === id)!
);

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ME";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getGreeting(name: string): string {
  const hour = new Date().getHours();
  const salutation =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = name.trim().split(/\s+/)[0] || "Maker";
  return `${salutation}, ${firstName}`;
}

function ThemeToggleIcon({ theme }: { theme: ThemeMode }) {
  if (theme === "lively-dark") {
    return <Moon className="h-4 w-4 text-[var(--accent)]" />;
  }
  return <Sun className="h-4 w-4 text-[var(--warm)]" />;
}

interface AppShellProps {
  onOpenSettings: () => void;
  children: React.ReactNode;
}

export function AppShell({ onOpenSettings, children }: AppShellProps) {
  const {
    activeTab,
    setActiveTab,
    theme,
    cycleTheme,
    data,
    setLowEnergyMode,
    storageUnavailable,
    exportBackup,
  } = useLifeOS();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [privateBannerDismissed, setPrivateBannerDismissed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrolledPastTitle, setScrolledPastTitle] = useState(false);
  const [edgeAura, setEdgeAura] = useState<{
    key: number;
    mode: "amber" | "sky";
  } | null>(null);
  const prevLowEnergyRef = React.useRef(data.lowEnergyMode);
  const lastNonFinanceTabRef = React.useRef<TabId>("dashboard");
  const scrolledRef = React.useRef(false);
  const scrolledPastTitleRef = React.useRef(false);

  React.useEffect(() => {
    if (activeTab !== "finance") {
      lastNonFinanceTabRef.current = activeTab;
    }
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  React.useEffect(() => {
    if (prevLowEnergyRef.current !== data.lowEnergyMode) {
      setEdgeAura((prev) => ({
        key: (prev?.key ?? 0) + 1,
        mode: data.lowEnergyMode ? "amber" : "sky",
      }));
    }
    prevLowEnergyRef.current = data.lowEnergyMode;
  }, [data.lowEnergyMode]);

  React.useEffect(() => {
    let rafId: number | null = null;

    const updateScrollFlags = () => {
      rafId = null;
      const y = window.scrollY;
      const nextScrolled = y > 10;
      const nextPastTitle = y > 44;
      if (scrolledRef.current !== nextScrolled) {
        scrolledRef.current = nextScrolled;
        setScrolled(nextScrolled);
      }
      if (scrolledPastTitleRef.current !== nextPastTitle) {
        scrolledPastTitleRef.current = nextPastTitle;
        setScrolledPastTitle(nextPastTitle);
      }
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateScrollFlags);
    };

    updateScrollFlags();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const currentNav =
    NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  const mobileItems = MOBILE_ITEMS;

  const initials = getInitials(data.profile.name);

  const streakDays = useMemo(
    () =>
      computeStreakDays(
        data.wins.map((w) => w.date),
        data.tasks.some((t) => t.completed)
      ),
    [data.wins, data.tasks]
  );

  const greetingTitle = useMemo(
    () => getGreeting(data.profile.name),
    [data.profile.name]
  );

  const handleCycleTheme = () => {
    cycleTheme();
  };

  return (
    <div className="relative flex min-h-screen bg-transparent text-[var(--text-primary)]">
      {/* GPU-friendly static CSS radial ambient canvas */}
      <div aria-hidden="true" className="liquid-ambient-bg" />

      {/* Subtle Apple-Style Screen Edge Aura on Low-Energy Toggle */}
      <AnimatePresence>
        {edgeAura ? (
          <m.div
            key={`edge-aura-${edgeAura.key}`}
            data-testid="low-energy-edge-aura"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.85, 0] }}
            transition={{
              duration: 0.85,
              ease: "easeInOut",
            }}
            onAnimationComplete={() =>
              setEdgeAura((curr) =>
                curr && curr.key === edgeAura.key ? null : curr
              )
            }
            style={{
              boxShadow:
                edgeAura.mode === "amber"
                  ? "inset 0 0 72px 14px rgba(245, 158, 11, 0.36), inset 0 0 22px 2px rgba(251, 191, 36, 0.48)"
                  : "inset 0 0 68px 12px rgba(56, 189, 248, 0.34), inset 0 0 20px 2px rgba(37, 99, 235, 0.4)",
            }}
            className="pointer-events-none fixed inset-0 z-50"
          />
        ) : null}
      </AnimatePresence>

      {/* Desktop Collapsible Sidebar (All 6 tabs) */}
      <aside
        className={cn(
          "liquid-glass sticky top-0 hidden h-screen shrink-0 flex-col border-y-0 border-l-0 transition-[width] duration-200 md:flex",
          sidebarCollapsed ? "w-[70px]" : "w-[236px]"
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center border-b border-[var(--border-subtle)] px-3.5",
            sidebarCollapsed ? "justify-center" : "justify-between"
          )}
        >
          {!sidebarCollapsed ? (
            <button
              type="button"
              data-testid="sidebar-solace-brand"
              onClick={() => setActiveTab("dashboard")}
              aria-label="Solace Dashboard"
              className="flex min-w-0 items-center rounded-xl py-1 pl-0.5 pr-2 text-left transition-opacity hover:opacity-85 cursor-pointer"
            >
              <SolaceLogo size={26} />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-xl p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav
          aria-label="Primary Navigation"
          className="flex-1 space-y-1 p-3"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <m.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={IOS_SPRING}
                onClick={() => setActiveTab(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={cn(
                  "group relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                  sidebarCollapsed && "justify-center px-0",
                  active
                    ? "text-[var(--accent-soft-text)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)]"
                )}
              >
                {active ? (
                  <m.span
                    layoutId="desktop-sidebar-active"
                    transition={IOS_SPRING}
                    className="absolute inset-0 rounded-xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)]"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "relative z-10 h-4 w-4 shrink-0",
                    active
                      ? "text-[var(--accent)]"
                      : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                  )}
                />
                {!sidebarCollapsed ? (
                  <span className="relative z-10 truncate">{item.label}</span>
                ) : null}
              </m.button>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-3">
          <button
            type="button"
            onClick={onOpenSettings}
            title={sidebarCollapsed ? "Profile & Settings" : undefined}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer",
              sidebarCollapsed && "justify-center px-0"
            )}
          >
            <ProfileAvatar
              initials={initials}
              avatarUrl={data.profile.avatarUrl}
              size="sm"
            />
            {!sidebarCollapsed ? (
              <span className="truncate">
                {data.profile.name || "Profile & Settings"}
              </span>
            ) : null}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        {/* Seamless iOS 26 Sticky Top Header */}
        <header
          data-scrolled={scrolled ? "true" : "false"}
          className={cn(
            "sticky top-0 z-30 flex h-14 items-center justify-between px-4 transition-[background-color,box-shadow] duration-300 md:px-6",
            scrolled
              ? "liquid-glass-header shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.28)]"
              : "bg-transparent shadow-none"
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {/* Clickable Profile Avatar on mobile */}
            <m.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={IOS_SPRING}
              onClick={onOpenSettings}
              aria-label="Open Profile & Settings"
              title={
                data.profile.name
                  ? `${data.profile.name} (Settings)`
                  : "Profile & Settings"
              }
              className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 cursor-pointer md:hidden"
            >
              <ProfileAvatar
                initials={initials}
                avatarUrl={data.profile.avatarUrl}
              />
            </m.button>

            <div className="min-w-0">
              <span
                data-testid="header-compact-title"
                className={cn(
                  "block truncate text-sm font-semibold tracking-[-0.015em] transition-opacity duration-200",
                  scrolledPastTitle
                    ? "opacity-100"
                    : "opacity-0 pointer-events-none"
                )}
              >
                {activeTab === "dashboard" ? greetingTitle : currentNav.label}
              </span>
            </div>
          </div>

          {/* Unified Top-Right Liquid Glass Action Capsule (Finance + Light/Dark Toggle) */}
          <div
            data-testid="header-action-capsule"
            className="liquid-glass-pill inline-flex shrink-0 items-center gap-0.5 rounded-full p-1"
          >
            <m.button
              type="button"
              whileTap={{ scale: 0.92 }}
              transition={IOS_SPRING}
              onClick={() =>
                setActiveTab(
                  activeTab === "finance"
                    ? lastNonFinanceTabRef.current
                    : "finance"
                )
              }
              aria-label="Finance"
              title={activeTab === "finance" ? "Close Finance" : "Finance"}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40",
                activeTab === "finance"
                  ? "bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)]"
              )}
            >
              <Wallet className="h-4 w-4" />
            </m.button>

            <span
              aria-hidden="true"
              className="h-4 w-px bg-[var(--border-subtle)]"
            />

            <m.button
              type="button"
              data-testid="header-theme-toggle"
              whileTap={{ scale: 0.92 }}
              transition={IOS_SPRING}
              onClick={handleCycleTheme}
              aria-label={
                theme === "lively-dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
              title={
                theme === "lively-dark"
                  ? "Lively Dark (click for Light)"
                  : "Sunny (click for Dark)"
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[var(--bg-subtle)]/70 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
            >
              <ThemeToggleIcon theme={theme} />
            </m.button>
          </div>
        </header>

        {/* Global Low-Energy Mode Dynamic Pill Across All 6 Tabs */}
        <AnimatePresence>
          {data.lowEnergyMode ? (
            <div className="pointer-events-none sticky top-14 z-20 flex justify-center px-4 pt-1 pb-2">
              <m.div
                key="low-energy-dynamic-pill"
                data-testid="low-energy-dynamic-pill"
                initial={{ opacity: 0, y: -14, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[var(--accent-soft-border)] bg-[var(--glass-pill-bg-mobile)] px-3.5 py-1.5 md:bg-[var(--glass-pill-bg)] md:backdrop-blur-xl shadow-[0_6px_22px_rgba(245,158,11,0.18),inset_0_1px_0.5px_rgba(255,255,255,0.75)] dark:shadow-[0_8px_24px_rgba(245,158,11,0.22),inset_0_1px_0.5px_rgba(255,255,255,0.28)]"
              >
                <BatteryLow className="h-3.5 w-3.5 shrink-0 text-[var(--accent)] drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]" />
                <span className="text-[11px] font-medium text-[var(--text-primary)] whitespace-nowrap">
                  Low-Energy Mode · Light focus
                </span>
                <button
                  type="button"
                  data-testid="low-energy-dynamic-pill-off"
                  onClick={() => setLowEnergyMode(false)}
                  className="rounded-full bg-[var(--accent-soft-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-soft-text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] cursor-pointer"
                >
                  Off
                </button>
              </m.div>
            </div>
          ) : null}
        </AnimatePresence>

        {/* Subtle Dismissible Private Browsing Warning Banner */}
        <AnimatePresence>
          {storageUnavailable && !privateBannerDismissed ? (
            <m.div
              key="private-browsing-banner"
              data-testid="private-browsing-banner"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="mx-auto w-full max-w-6xl px-4 pt-2 md:px-6"
            >
              <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[var(--warm-soft-border)] bg-[var(--warm-soft-bg)] px-3.5 py-2 text-xs text-[var(--warm-soft-text)]">
                <div className="flex min-w-0 items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--warm)]" />
                  <p className="text-[11px] font-medium leading-snug">
                    Private browsing detected — download a JSON backup before
                    closing this tab.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={exportBackup}
                    className="rounded-full border border-[var(--warm-soft-border)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    Backup
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrivateBannerDismissed(true)}
                    aria-label="Dismiss private browsing warning"
                    className="rounded-lg p-1 text-[var(--warm-soft-text)] opacity-75 transition-opacity hover:opacity-100 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </m.div>
          ) : null}
        </AnimatePresence>

        {/* Main Scrollable Content (generous pb-28 bottom clearance above floating glass dock) */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-2 md:px-6 md:pb-10">
          <AnimatePresence mode="popLayout" initial={false}>
            {activeTab === "finance" ? (
              <m.div
                key="tab-finance"
                data-testid="finance-morph-view"
                initial={{ opacity: 0, scale: 0.96, y: -8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{
                  opacity: 0,
                  scale: 0.97,
                  y: -6,
                  pointerEvents: "none",
                }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                <div
                  data-testid="page-large-title"
                  className="mb-4 space-y-0.5 pt-1"
                >
                  <h1 className="text-3xl font-bold leading-tight tracking-[-0.025em]">
                    {currentNav.label}
                  </h1>
                  <p className="text-xs text-[var(--text-muted)]">
                    {currentNav.subtitle}
                  </p>
                </div>
                {children}
              </m.div>
            ) : (
              <m.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                <div
                  data-testid={
                    activeTab === "dashboard"
                      ? "dashboard-large-title"
                      : "page-large-title"
                  }
                  className="mb-4 space-y-0.5 pt-1"
                >
                  {activeTab === "dashboard" ? (
                    <div
                      data-testid="page-large-title"
                      className="flex flex-wrap items-center gap-2.5"
                    >
                      <h1 className="text-3xl font-bold leading-tight tracking-[-0.025em]">
                        {greetingTitle}
                      </h1>
                      {streakDays > 0 ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--warm-soft-border)] bg-[var(--warm-soft-bg)] px-2.5 py-0.5 tabular-nums text-[11px] font-semibold text-[var(--warm-soft-text)]">
                          <Flame className="h-3 w-3 text-[var(--warm)]" />
                          {streakDays}d streak
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <h1 className="text-3xl font-bold leading-tight tracking-[-0.025em]">
                      {currentNav.label}
                    </h1>
                  )}
                  <p className="text-xs text-[var(--text-muted)]">
                    {currentNav.subtitle}
                  </p>
                </div>
                {children}
              </m.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Interactive Hold-and-Slide Liquid Glass Mobile Dock */}
      <MobileGlassDock
        items={mobileItems}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />
    </div>
  );
}

function ProfileAvatar({
  initials,
  avatarUrl,
  size = "md",
}: {
  initials: string;
  avatarUrl?: string;
  size?: "sm" | "md";
}) {
  const dims = size === "sm" ? "h-6 w-6 text-[10px]" : "h-8 w-8 text-[11px]";

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt="Profile avatar"
        className={cn(
          "rounded-full border border-[var(--accent-soft-border)] object-cover",
          dims
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] font-semibold text-[var(--accent-soft-text)]",
        dims
      )}
    >
      {initials}
    </span>
  );
}
