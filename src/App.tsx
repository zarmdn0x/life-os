import { useState } from "react";
import { Toaster } from "sonner";
import { LifeOSProvider, useLifeOS } from "@/context/LifeOSContext";
import { AppShell } from "@/components/layout/AppShell";
import { CloudSyncModal } from "@/components/modals/CloudSyncModal";
import { CommandMenu } from "@/components/modals/CommandMenu";
import {
  ONBOARDING_STORAGE_KEY,
  OnboardingModal,
} from "@/components/modals/OnboardingModal";
import { QuickAddTaskModal } from "@/components/modals/QuickAddTaskModal";
import { DashboardTab } from "@/components/tabs/DashboardTab";
import { RealWorkTab } from "@/components/tabs/RealWorkTab";
import { SprintTab } from "@/components/tabs/SprintTab";
import { ProjectsTab } from "@/components/tabs/ProjectsTab";
import { VibeLabTab } from "@/components/tabs/VibeLabTab";
import { FinanceTab } from "@/components/tabs/FinanceTab";

function LifeOSWorkspace() {
  const { activeTab, theme } = useLifeOS();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(ONBOARDING_STORAGE_KEY);
    } catch {
      return false;
    }
  });

  return (
    <>
      <AppShell onOpenSettings={() => setSettingsOpen(true)}>
        {activeTab === "dashboard" ? <DashboardTab /> : null}
        {activeTab === "real-work" ? <RealWorkTab /> : null}
        {activeTab === "sprint" ? <SprintTab /> : null}
        {activeTab === "projects" ? <ProjectsTab /> : null}
        {activeTab === "vibe-lab" ? <VibeLabTab /> : null}
        {activeTab === "finance" ? <FinanceTab /> : null}
      </AppShell>

      <QuickAddTaskModal />
      <CommandMenu
        open={commandOpen}
        onOpenChange={setCommandOpen}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <CloudSyncModal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onOpenTutorial={() => setOnboardingOpen(true)}
      />
      <OnboardingModal
        open={onboardingOpen}
        onOpenChange={setOnboardingOpen}
      />

      <Toaster
        position="top-center"
        theme={theme === "lively-dark" ? "dark" : "light"}
        offset={16}
        mobileOffset={16}
        className="!pointer-events-auto !z-[100]"
        toastOptions={{
          style: {
            background: "var(--glass-pill-bg)",
            backdropFilter: "blur(24px) saturate(190%)",
            WebkitBackdropFilter: "blur(24px) saturate(190%)",
            border: "1px solid var(--glass-border-outer)",
            boxShadow: "var(--glass-pill-shadow)",
            borderRadius: "9999px",
            color: "var(--text-primary)",
            padding: "8px 16px",
            width: "fit-content",
            maxWidth: "min(92vw, 420px)",
            marginInline: "auto",
          },
          classNames: {
            toast:
              "!pointer-events-auto !rounded-full !text-xs !font-medium !text-[var(--text-primary)]",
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
    <LifeOSProvider>
      <LifeOSWorkspace />
    </LifeOSProvider>
  );
}

export default App;
