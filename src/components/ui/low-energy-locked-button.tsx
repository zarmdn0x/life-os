import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Lock, Plus } from "lucide-react";
import { useLifeOS } from "@/context/LifeOSContext";
import { IOS_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Button, type ButtonProps } from "@/components/ui/button";

interface LowEnergyLockedButtonProps {
  label: string;
  lockMessage: string;
  onClick: () => void;
  icon?: React.ReactNode;
  className?: string;
  size?: ButtonProps["size"];
  noticeAlign?: "left" | "right" | "center";
}

export function LowEnergyLockedButton({
  label,
  lockMessage,
  onClick,
  icon,
  className,
  size = "sm",
  noticeAlign = "right",
}: LowEnergyLockedButtonProps) {
  const { data, setLowEnergyMode } = useLifeOS();
  const [wiggleTick, setWiggleTick] = React.useState(0);
  const [noticeOpen, setNoticeOpen] = React.useState(false);
  const [noticePos, setNoticePos] = React.useState<{
    top: number;
    left: number;
    openUp: boolean;
  }>({ top: 0, left: 16, openUp: false });

  const btnRef = React.useRef<HTMLButtonElement | null>(null);
  const noticeRef = React.useRef<HTMLDivElement | null>(null);

  const NOTICE_WIDTH = 240;

  const updateNoticePosition = React.useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const openUp = rect.bottom + 116 > window.innerHeight - 16 && rect.top > 130;
    const rawLeft =
      noticeAlign === "left"
        ? rect.left
        : noticeAlign === "center"
          ? rect.left + rect.width / 2 - NOTICE_WIDTH / 2
          : rect.right - NOTICE_WIDTH;
    const clampedLeft = Math.max(
      12,
      Math.min(rawLeft, window.innerWidth - NOTICE_WIDTH - 12)
    );
    const top = openUp ? rect.top - 8 : rect.bottom + 8;
    setNoticePos({ top, left: clampedLeft, openUp });
  }, [noticeAlign]);

  React.useEffect(() => {
    if (!data.lowEnergyMode) {
      setNoticeOpen(false);
    }
  }, [data.lowEnergyMode]);

  React.useEffect(() => {
    if (!noticeOpen) return;
    updateNoticePosition();

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (btnRef.current?.contains(target) || noticeRef.current?.contains(target)) {
        return;
      }
      setNoticeOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNoticeOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", updateNoticePosition);
    window.addEventListener("scroll", updateNoticePosition, true);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", updateNoticePosition);
      window.removeEventListener("scroll", updateNoticePosition, true);
    };
  }, [noticeOpen, updateNoticePosition]);

  if (!data.lowEnergyMode) {
    return (
      <Button
        type="button"
        variant="primary"
        size={size}
        onClick={onClick}
        className={className}
      >
        {icon ?? <Plus className="h-3.5 w-3.5" />}
        {label}
      </Button>
    );
  }

  const handleLockedTap = () => {
    setWiggleTick((t) => t + 1);
    updateNoticePosition();
    setNoticeOpen(true);
  };

  const portalNotice =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {noticeOpen ? (
              <div
                data-low-energy-notice-portal="true"
                style={{
                  position: "fixed",
                  top: noticePos.top,
                  left: noticePos.left,
                  width: NOTICE_WIDTH,
                  transform: noticePos.openUp ? "translateY(-100%)" : undefined,
                  zIndex: 85,
                }}
                className="pointer-events-auto"
              >
                <motion.div
                  ref={noticeRef}
                  data-testid="low-energy-lock-notice"
                  initial={{
                    opacity: 0,
                    scale: 0.94,
                    y: noticePos.openUp ? 4 : -4,
                  }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    scale: 0.94,
                    y: noticePos.openUp ? 4 : -4,
                  }}
                  transition={IOS_SPRING}
                  className="liquid-glass rounded-2xl border !border-[var(--accent-soft-border)] p-3 shadow-xl"
                >
                  <p className="text-[11px] font-medium leading-relaxed text-[var(--text-primary)]">
                    {lockMessage}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setNoticeOpen(false);
                      setLowEnergyMode(false);
                    }}
                    className="mt-2 inline-flex w-full items-center justify-center rounded-xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent-soft-text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] cursor-pointer"
                  >
                    Turn off Low-Energy
                  </button>
                </motion.div>
              </div>
            ) : null}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <>
      <motion.button
        ref={btnRef}
        type="button"
        data-testid="low-energy-locked-btn"
        aria-label={`${label} (paused in Low-Energy Mode)`}
        aria-expanded={noticeOpen}
        onClick={handleLockedTap}
        animate={
          wiggleTick > 0
            ? {
                x: [0, -5, 5, -3, 3, 0],
                transition: { duration: 0.38, ease: "easeInOut" },
              }
            : { x: 0 }
        }
        key={`locked-${wiggleTick}`}
        className={cn(
          "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] px-3 text-xs font-medium text-[var(--accent-soft-text)] md:backdrop-blur-md transition-colors hover:bg-[var(--accent-soft-border)]/40 cursor-pointer",
          className
        )}
      >
        <Lock className="h-3 w-3 shrink-0" />
        <span>{label}</span>
      </motion.button>
      {portalNotice}
    </>
  );
}
