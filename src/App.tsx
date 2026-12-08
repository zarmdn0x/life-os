import { Suspense, lazy, useEffect, useState } from "react";
import { LazyMotion } from "framer-motion";
import { Toaster } from "sonner";
import { LifeOSProvider, useLifeOS } from "@/context/LifeOSContext";
import { ONBOARDING_STORAGE_KEY } from "@/lib/constants";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardTab } from "@/components/tabs/DashboardTab";

const loadMotionFeatures = () =>
  import("@/lib/motion-features").then((mod) => mod.default);

const RealWorkTab = lazy(() =>
  import("@/components/tabs/RealWorkTab").then((mod) => ({
    default: mod.RealWorkTab,
  }))
);
const SprintTab = lazy(() =>
  import("@/components/tabs/SprintTab").then((mod) => ({
    default: mod.SprintTab,
  }))
);
const ProjectsTab = lazy(() =>
  import("@/components/tabs/ProjectsTab").then((mod) => ({
    default: mod.ProjectsTab,
  }))
);
const VibeLabTab = lazy(() =>
  import("@/components/tabs/VibeLabTab").then((mod) => ({
    default: mod.VibeLabTab,
  }))
);
const FinanceTab = lazy(() =>
  import("@/components/tabs/FinanceTab").then((mod) => ({
    default: mod.FinanceTab,
  }))
);

const CloudSyncModal = lazy(() =>
  import("@/components/modals/CloudSyncModal").then((mod) => ({
    default: mod.CloudSyncModal,
  }))
);
const CommandMenu = lazy(() =>
  import("@/components/modals/CommandMenu").then((mod) => ({
    default: mod.CommandMenu,
  }))
);
const OnboardingModal = lazy(() =>
  import("@/components/modals/OnboardingModal").then((mod) => ({
    default: mod.OnboardingModal,
  }))
);
const QuickAddTaskModal = lazy(() =>
  import("@/components/modals/QuickAddTaskModal").then((mod) => ({
    default: mod.QuickAddTaskModal,
  }))
);

function TabFallback() {
  return (
    <div
      aria-hidden="true"
      className="space-y-3.5 animate-pulse"
    >
      <div className="liquid-glass-card h-28 rounded-3xl" />
      <div className="grid gap-3.5 md:grid-cols-2">
        <div className="liquid-glass-card h-44 rounded-3xl" />
        <div className="liquid-glass-card h-44 rounded-3xl" />
      </div>
    </div>
  );
}

function LifeOSWorkspace() {
  const { activeTab, theme, quickAddTaskOpen } = useLifeOS();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsMounted, setSettingsMounted] = useState(false);

  const [commandOpen, setCommandOpen] = useState(false);
  const [commandMounted, setCommandMounted] = useState(false);

  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(ONBOARDING_STORAGE_KEY);
    } catch {
      return true;
    }
  });
  const [onboardingMounted, setOnboardingMounted] = useState(onboardingOpen);
  const [quickAddMounted, setQuickAddMounted] = useState(false);

  useEffect(() => {
    if (quickAddTaskOpen) {
      setQuickAddMounted(true);
    }
  }, [quickAddTaskOpen]);

  // Global Ctrl+K / Cmd+K shortcut lives here so CommandMenu chunk loads on demand
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandMounted(true);
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleOpenSettings = () => {
    setSettingsMounted(true);
    setSettingsOpen(true);
  };

  const handleOpenTutorial = () => {
    setOnboardingMounted(true);
    setOnboardingOpen(true);
  };

  const handleOpenCommandMenu = () => {
    setCommandMounted(true);
    setCommandOpen(true);
  };

  return (
    <>
      <AppShell onOpenSettings={handleOpenSettings}>
        {activeTab === "dashboard" ? (
          <DashboardTab />
        ) : (
          <Suspense fallback={<TabFallback />}>
            {activeTab === "real-work" ? <RealWorkTab /> : null}
            {activeTab === "sprint" ? <SprintTab /> : null}
            {activeTab === "projects" ? <ProjectsTab /> : null}
            {activeTab === "vibe-lab" ? <VibeLabTab /> : null}
            {activeTab === "finance" ? <FinanceTab /> : null}
          </Suspense>
        )}
      </AppShell>

      {quickAddMounted ? (
        <Suspense fallback={null}>
          <QuickAddTaskModal />
        </Suspense>
      ) : null}

      {commandMounted ? (
        <Suspense fallback={null}>
          <CommandMenu
            open={commandOpen}
            onOpenChange={setCommandOpen}
            onOpenSettings={handleOpenSettings}
          />
        </Suspense>
      ) : null}

      {settingsMounted ? (
        <Suspense fallback={null}>
          <CloudSyncModal
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
            onOpenTutorial={handleOpenTutorial}
            onOpenCommandMenu={handleOpenCommandMenu}
          />
        </Suspense>
      ) : null}

      {onboardingMounted ? (
        <Suspense fallback={null}>
          <OnboardingModal
            open={onboardingOpen}
            onOpenChange={setOnboardingOpen}
          />
        </Suspense>
      ) : null}

      <Toaster
        position="top-center"
        theme={theme === "lively-dark" ? "dark" : "light"}
        offset={16}
        mobileOffset={16}
        className="!pointer-events-auto !z-[100]"
        toastOptions={{
          style: {
            borderRadius: "9999px",
            color: "var(--text-primary)",
            padding: "8px 16px",
            width: "fit-content",
            maxWidth: "min(92vw, 420px)",
            marginInline: "auto",
          },
          classNames: {
            toast:
              "liquid-glass-toast !pointer-events-auto !rounded-full !text-xs !font-medium !text-[var(--text-primary)]",
            description: "!text-[11px] !text-[var(--text-muted)]",
            actionButton:
              "!rounded-full !bg-[var(--accent)] !px-3 !py-1 !text-[11px] !font-semibold !text-[var(--accent-ink)] hover:!bg-[var(--accent-hover)]",
            cancelButton:
              "!rounded-full !bg-[var(--bg-subtle)] !px-3 !py-1 !text-[11px] !text-[var(--text-secondary)]",
          },
        }}
      />
    </>
  );
}

export function App() {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <LifeOSProvider>
        <LifeOSWorkspace />
      </LifeOSProvider>
    </LazyMotion>
  );
}

export default App;
