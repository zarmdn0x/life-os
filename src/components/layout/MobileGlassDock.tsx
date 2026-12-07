import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  m,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import { TabId } from "@/types/life-os";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/useMediaQuery";

export interface DockNavItem {
  id: TabId;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface MobileGlassDockProps {
  items: DockNavItem[];
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

interface SlotMetric {
  left: number;
  width: number;
}

const DOCK_SPRING = {
  stiffness: 350,
  damping: 30,
  mass: 0.75,
} as const;

const OPTICAL_SPRING = {
  type: "spring",
  stiffness: 450,
  damping: 28,
  mass: 0.6,
} as const;

const SCROLL_HIDE_TRANSITION = {
  duration: 0.45,
  ease: [0.22, 1, 0.36, 1],
} as const;

const LENS_HORIZONTAL_INSET = 2;

/**
 * Convex rounded-pill displacement map SVG data URI (120x56):
 * - Center capsule stays neutral rgb(128, 128, 128) so icon/label stay crisp
 * - Outer rounded rim encodes directional Red (X) & Green (Y) refraction gradients
 */
const CONVEX_PILL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 56" width="120" height="56"><defs><linearGradient id="gx" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="rgb(255,128,128)"/><stop offset="16%" stop-color="rgb(128,128,128)" stop-opacity="0"/><stop offset="84%" stop-color="rgb(128,128,128)" stop-opacity="0"/><stop offset="100%" stop-color="rgb(0,128,128)"/></linearGradient><linearGradient id="gy" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="rgb(128,255,128)"/><stop offset="22%" stop-color="rgb(128,128,128)" stop-opacity="0"/><stop offset="78%" stop-color="rgb(128,128,128)" stop-opacity="0"/><stop offset="100%" stop-color="rgb(128,0,128)"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="2"/></filter></defs><rect width="120" height="56" rx="28" fill="rgb(128,128,128)"/><rect width="120" height="56" rx="28" fill="url(#gx)"/><rect width="120" height="56" rx="28" fill="url(#gy)"/><rect x="13" y="9" width="94" height="38" rx="19" fill="rgb(128,128,128)" filter="url(#b)"/></svg>`;
const CONVEX_PILL_DISPLACEMENT_URI = `data:image/svg+xml;utf8,${encodeURIComponent(
  CONVEX_PILL_SVG
)}`;

export function MobileGlassDock({
  items,
  activeTab,
  onSelectTab,
}: MobileGlassDockProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const trackRectRef = useRef<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });
  const metricsRef = useRef<SlotMetric[]>([]);
  const [hasMetrics, setHasMetrics] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const [dockHidden, setDockHidden] = useState(false);
  const enableSvgDisplacement = useMediaQuery(
    "(min-width: 769px) and (pointer: fine)"
  );

  const isScrubbingRef = useRef(false);
  const startXRef = useRef(0);
  const movedRef = useRef(false);
  const scrubHandledRef = useRef(false);
  const previewIdxRef = useRef<number | null>(null);
  const initializedRef = useRef(false);
  const activeIdxRef = useRef(0);
  const dockHiddenRef = useRef(false);

  const setDockHiddenIfChanged = useCallback((next: boolean) => {
    if (dockHiddenRef.current !== next) {
      dockHiddenRef.current = next;
      setDockHidden(next);
    }
  }, []);

  const activeIdx = items.findIndex((item) => item.id === activeTab);
  activeIdxRef.current = activeIdx;
  const prevActiveIdxRef = useRef(activeIdx);
  const slotCount = Math.max(1, items.length);

  const rawX = useMotionValue(0);
  const rawW = useMotionValue(68);
  const lensX = useSpring(rawX, DOCK_SPRING);
  const lensW = useSpring(rawW, DOCK_SPRING);

  // Velocity-driven organic liquid stretch & squash (zero layout thrashing)
  const xVelocity = useVelocity(lensX);
  const stretchXRaw = useTransform(
    xVelocity,
    [-1400, 0, 1400],
    [1.14, 1, 1.14],
    { clamp: true }
  );
  const squashYRaw = useTransform(
    xVelocity,
    [-1400, 0, 1400],
    [0.94, 1, 0.94],
    { clamp: true }
  );
  const velocityScaleX = useSpring(stretchXRaw, DOCK_SPRING);
  const velocityScaleY = useSpring(squashYRaw, DOCK_SPRING);

  const holdLift = useSpring(1, DOCK_SPRING);
  const lensScaleX = useTransform([holdLift, velocityScaleX], ([h, vx]) =>
    Math.min(1.16, (h as number) * (vx as number))
  );
  const lensScaleY = useTransform([holdLift, velocityScaleY], ([h, vy]) =>
    Math.max(0.94, Math.min(1.08, (h as number) * (vy as number)))
  );

  const measureGeometry = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    trackRectRef.current = { left: rect.left, width: rect.width };
    if (rect.width <= 0) return;

    const fallbackW = rect.width / slotCount;
    const measured: SlotMetric[] = items.map((_, i) => {
      const btn = buttonRefs.current[i];
      if (btn && btn.offsetWidth > 0) {
        return {
          left: btn.offsetLeft + LENS_HORIZONTAL_INSET,
          width: Math.max(44, btn.offsetWidth - LENS_HORIZONTAL_INSET * 2),
        };
      }
      return {
        left: i * fallbackW + LENS_HORIZONTAL_INSET,
        width: Math.max(44, fallbackW - LENS_HORIZONTAL_INSET * 2),
      };
    });

    metricsRef.current = measured;
    setHasMetrics(true);

    const idx = activeIdxRef.current;
    if (idx >= 0 && measured[idx] && !isScrubbingRef.current) {
      rawX.jump(measured[idx].left);
      lensX.jump(measured[idx].left);
      rawW.jump(measured[idx].width);
      lensW.jump(measured[idx].width);
      initializedRef.current = true;
    }
  }, [items, lensW, lensX, rawW, rawX, slotCount]);

  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    measureGeometry();
    const ro = new ResizeObserver(measureGeometry);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measureGeometry]);

  useEffect(() => {
    const prevIdx = prevActiveIdxRef.current;
    prevActiveIdxRef.current = activeIdx;

    if (isScrubbingRef.current || activeIdx < 0) return;
    const metric = metricsRef.current[activeIdx];
    if (metric) {
      if (prevIdx < 0) {
        // Returning from a non-dock tab (e.g. Finance): snap immediately cleanly
        rawX.jump(metric.left);
        lensX.jump(metric.left);
        rawW.jump(metric.width);
        lensW.jump(metric.width);
      } else {
        rawX.set(metric.left);
        rawW.set(metric.width);
      }
    }
  }, [activeIdx, hasMetrics, lensW, lensX, rawW, rawX]);

  // Show dock immediately when switching tabs
  useEffect(() => {
    setDockHiddenIfChanged(false);
  }, [activeTab, setDockHiddenIfChanged]);

  // Smooth iOS-style auto-hide on vertical scroll (rAF-throttled, zero redundant state updates)
  useEffect(() => {
    let lastY = window.scrollY;
    let accum = 0;
    let rafId: number | null = null;

    const updateDockOnFrame = () => {
      rafId = null;
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;

      if (isScrubbingRef.current) {
        setDockHiddenIfChanged(false);
        accum = 0;
        return;
      }

      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      if (y <= 16 || (maxScroll > 32 && y >= maxScroll - 24)) {
        setDockHiddenIfChanged(false);
        accum = 0;
        return;
      }

      if ((delta > 0 && accum < 0) || (delta < 0 && accum > 0)) {
        accum = delta;
      } else {
        accum += delta;
      }

      if (accum > 24) {
        setDockHiddenIfChanged(true);
      } else if (accum < -12) {
        setDockHiddenIfChanged(false);
      }
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateDockOnFrame);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [setDockHiddenIfChanged]);

  // Zero DOM reads during pointermove — reads strictly from cached metricsRef & trackRectRef
  const computeFromCachedGeometry = (clientX: number) => {
    const { left, width } = trackRectRef.current;
    const metrics = metricsRef.current;
    if (width <= 0 || metrics.length === 0) {
      return { clampedLeft: 0, idx: 0, width: 68 };
    }

    const relX = clientX - left;
    let idx = slotCount - 1;
    for (let i = 0; i < metrics.length; i++) {
      const m = metrics[i];
      if (relX < m.left + m.width) {
        idx = i;
        break;
      }
    }
    idx = Math.max(0, Math.min(slotCount - 1, idx));

    const firstLeft = metrics[0].left;
    const lastRight =
      metrics[metrics.length - 1].left + metrics[metrics.length - 1].width;
    const targetW = metrics[idx].width;
    const clampedLeft = Math.max(
      firstLeft,
      Math.min(lastRight - targetW, relX - targetW / 2)
    );
    return { clampedLeft, idx, width: targetW };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el) return;
    measureGeometry();
    el.setPointerCapture?.(e.pointerId);

    const { idx } = computeFromCachedGeometry(e.clientX);
    const exact = metricsRef.current[idx];

    const wasHidden = activeIdxRef.current < 0;
    isScrubbingRef.current = true;
    startXRef.current = e.clientX;
    movedRef.current = false;
    scrubHandledRef.current = false;
    previewIdxRef.current = idx;

    setIsScrubbing(true);
    setPreviewIdx(idx);

    if (exact) {
      if (wasHidden) {
        rawX.jump(exact.left);
        lensX.jump(exact.left);
        rawW.jump(exact.width);
        lensW.jump(exact.width);
      } else {
        rawX.set(exact.left);
        rawW.set(exact.width);
      }
    }
    holdLift.set(1.06);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current) return;
    if (!movedRef.current && Math.abs(e.clientX - startXRef.current) > 4) {
      movedRef.current = true;
    }

    const { clampedLeft, idx, width } = computeFromCachedGeometry(e.clientX);
    if (movedRef.current) {
      rawX.set(clampedLeft);
      rawW.set(width);
    }

    if (previewIdxRef.current !== idx) {
      previewIdxRef.current = idx;
      setPreviewIdx(idx);
    }
  };

  const finishScrub = (
    e: React.PointerEvent<HTMLDivElement>,
    commitSelection: boolean
  ) => {
    if (!isScrubbingRef.current) return;
    const el = trackRef.current;
    if (el && el.hasPointerCapture?.(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }

    const { idx } = computeFromCachedGeometry(e.clientX);
    const targetIdx = previewIdxRef.current ?? idx;

    isScrubbingRef.current = false;
    setIsScrubbing(false);
    setPreviewIdx(null);
    previewIdxRef.current = null;

    holdLift.set(1);

    const targetMetric = metricsRef.current[targetIdx];
    const activeMetric =
      activeIdx >= 0 ? metricsRef.current[activeIdx] : undefined;

    if (commitSelection && items[targetIdx]) {
      scrubHandledRef.current = true;
      if (targetMetric) {
        rawX.set(targetMetric.left);
        rawW.set(targetMetric.width);
      }
      onSelectTab(items[targetIdx].id);
    } else if (activeMetric) {
      rawX.set(activeMetric.left);
      rawW.set(activeMetric.width);
    }
  };

  const highlightedIdx =
    isScrubbing && previewIdx !== null ? previewIdx : activeIdx;
  const showLens = (isScrubbing || activeIdx >= 0) && hasMetrics;

  return (
    <m.div
      data-testid="mobile-glass-dock-wrapper"
      data-hidden={dockHidden ? "true" : "false"}
      animate={{
        y: dockHidden ? 110 : 0,
        opacity: dockHidden ? 0 : 1,
      }}
      transition={SCROLL_HIDE_TRANSITION}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:hidden"
    >
      {/* Convex pill-edge optical displacement SVG filter for iOS 26 refraction (desktop fine-pointer only) */}
      {enableSvgDisplacement ? (
        <svg
          aria-hidden="true"
          width="0"
          height="0"
          className="pointer-events-none absolute h-0 w-0 overflow-hidden"
        >
          <defs>
            <filter
              id="liquid-glass-lens"
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={CONVEX_PILL_DISPLACEMENT_URI}
                preserveAspectRatio="none"
                result="dispMap"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="dispMap"
                scale="18"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      ) : null}

      <nav
        aria-label="Mobile Navigation"
        className={cn(
          "liquid-glass-dock mx-auto max-w-md rounded-full px-2.5 py-2.5 touch-none select-none",
          dockHidden ? "pointer-events-none" : "pointer-events-auto"
        )}
      >
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishScrub(e, true)}
          onPointerCancel={(e) => finishScrub(e, false)}
          className="relative grid w-full grid-cols-5 items-center"
        >
          {/* Convex Edge-Refracting Liquid Glass Lens (hidden on non-dock tabs like Finance) */}
          <AnimatePresence>
            {showLens ? (
              <m.div
                key="dock-glass-lens"
                aria-hidden="true"
                data-testid="liquid-glass-lens"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                className={cn(
                  "liquid-glass-lens pointer-events-none absolute inset-y-0 left-0 rounded-full",
                  isScrubbing && "liquid-glass-lens-active"
                )}
                style={{
                  width: lensW,
                  x: lensX,
                  scaleX: lensScaleX,
                  scaleY: lensScaleY,
                }}
              >
                <span
                  aria-hidden="true"
                  className="liquid-glass-lens-refract pointer-events-none absolute inset-[1px] rounded-full"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2.5 top-[2px] h-[44%] rounded-full bg-gradient-to-b from-white/60 to-transparent dark:from-white/30"
                />
              </m.div>
            ) : null}
          </AnimatePresence>

          {items.map((item, idx) => {
            const Icon = item.icon;
            const isHighlighted = highlightedIdx === idx;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                ref={(el) => {
                  buttonRefs.current[idx] = el;
                }}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  if (scrubHandledRef.current || movedRef.current) {
                    scrubHandledRef.current = false;
                    movedRef.current = false;
                    return;
                  }
                  onSelectTab(item.id);
                }}
                className={cn(
                  "relative z-10 flex min-w-0 flex-col items-center justify-center rounded-full py-2 text-[10px] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40",
                  isHighlighted
                    ? "font-semibold text-[var(--accent)]"
                    : "font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                <m.span
                  data-testid={`dock-tab-content-${item.id}`}
                  animate={{
                    scale: isHighlighted ? (isScrubbing ? 1.12 : 1.06) : 1,
                    y: isHighlighted ? (isScrubbing ? -1.5 : -0.5) : 0,
                  }}
                  transition={OPTICAL_SPRING}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 origin-center",
                    isScrubbing && "will-change-transform"
                  )}
                >
                  <Icon className="h-[17px] w-[17px]" />
                  <span className="max-w-full whitespace-nowrap px-0.5 leading-tight">
                    {item.shortLabel}
                  </span>
                </m.span>
              </button>
            );
          })}
        </div>
      </nav>
    </m.div>
  );
}
