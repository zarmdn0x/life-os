import { useEffect } from "react";
import { Command } from "cmdk";
import {
  BatteryLow,
  Briefcase,
  ExternalLink,
  Flame,
  FlaskConical,
  LayoutDashboard,
  Package,
  Palette,
  Plus,
  Search,
  User,
  Wallet,
} from "lucide-react";
import { useLifeOS } from "@/context/LifeOSContext";
import { TabId } from "@/types/life-os";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenSettings: () => void;
}

const TAB_OPTIONS: {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "dashboard", label: "Go to Dashboard", icon: LayoutDashboard },
  { id: "real-work", label: "Go to Career", icon: Briefcase },
  { id: "sprint", label: "Go to Sprint", icon: Flame },
  { id: "projects", label: "Go to Projects", icon: Package },
  { id: "vibe-lab", label: "Go to Lab", icon: FlaskConical },
  { id: "finance", label: "Go to Finance", icon: Wallet },
];

export function CommandMenu({
  open,
  onOpenChange,
  onOpenSettings,
}: CommandMenuProps) {
  const {
    data,
    cycleTheme,
    setActiveTab,
    setLowEnergyMode,
    setQuickAddTaskOpen,
  } = useLifeOS();

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const runAndClose = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-md">
        <DialogTitle className="sr-only">Command Menu</DialogTitle>
        <DialogDescription className="sr-only">
          Jump to tabs, run quick actions, or open quick links.
        </DialogDescription>
        <Command className="flex w-full flex-col bg-transparent text-[var(--text-primary)]">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-3.5 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <Command.Input
              autoFocus
              placeholder="Type a command, tab, or link..."
              className="h-8 w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>

          <Command.List className="max-h-[340px] overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-xs text-[var(--text-muted)]">
              No matching commands found.
            </Command.Empty>

            <Command.Group
              heading="Quick Actions"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
            >
              <CommandItem
                onSelect={() => runAndClose(() => setQuickAddTaskOpen(true))}
              >
                <Plus className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Quick Add Task</span>
              </CommandItem>

              <CommandItem
                onSelect={() =>
                  runAndClose(() => {
                    setLowEnergyMode(!data.lowEnergyMode);
                  })
                }
              >
                <BatteryLow className="h-3.5 w-3.5 text-[var(--warm)]" />
                <span>
                  {data.lowEnergyMode
                    ? "Turn Off Low-Energy Mode"
                    : "Turn On Low-Energy Mode"}
                </span>
              </CommandItem>

              <CommandItem
                onSelect={() =>
                  runAndClose(() => {
                    cycleTheme();
                  })
                }
              >
                <Palette className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Toggle Light / Dark Theme</span>
              </CommandItem>

              <CommandItem onSelect={() => runAndClose(onOpenSettings)}>
                <User className="h-3.5 w-3.5" />
                <span>Profile & Settings</span>
              </CommandItem>
            </Command.Group>

            <Command.Group
              heading="Navigate"
              className="mt-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
            >
              {TAB_OPTIONS.map((tab) => {
                const Icon = tab.icon;
                return (
                  <CommandItem
                    key={tab.id}
                    onSelect={() => runAndClose(() => setActiveTab(tab.id))}
                  >
                    <Icon className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    <span>{tab.label}</span>
                  </CommandItem>
                );
              })}
            </Command.Group>

            {data.quickLinks.length > 0 ? (
              <Command.Group
                heading="Quick Links"
                className="mt-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
              >
                {data.quickLinks.map((lnk) => (
                  <CommandItem
                    key={lnk.id}
                    onSelect={() =>
                      runAndClose(() => {
                        window.open(lnk.url, "_blank", "noopener,noreferrer");
                      })
                    }
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    <span className="flex-1 truncate">Open {lnk.label}</span>
                    {lnk.group ? (
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {lnk.group}
                      </span>
                    ) : null}
                  </CommandItem>
                ))}
              </Command.Group>
            ) : null}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function CommandItem({
  children,
  onSelect,
}: {
  children: React.ReactNode;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors aria-selected:bg-[var(--accent-soft-bg)] aria-selected:text-[var(--accent-soft-text)]"
    >
      {children}
    </Command.Item>
  );
}
