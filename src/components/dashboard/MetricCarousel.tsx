import React, { useLayoutEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  MotionValue,
  PanInfo,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { IOS_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface MetricCarouselSlideData {
  id: string;
  label: string;
  value: string;
  secondaryValue?: string;
  subtitle?: string;
  ctaLabel: string;
  accentValue?: boolean;
  icon: React.ReactNode;
  onNavigate: () => void;
}

interface MetricCarouselProps {
  slides: MetricCarouselSlideData[];
}

const CAROUSEL_SPRING = {
  type: "spring",
  stiffness: 320,
  damping: 32,
  mass: 0.8,
} as const;

const DOT_SPRING = {
  type: "spring",
  stiffness: 380,
  damping: 30,
} as const;

function MetricSlide({
  slide,
  index,
  slideWidth,
  x,
  onActivate,
}: {
  slide: MetricCarouselSlideData;
  index: number;
  slideWidth: number;
  x: MotionValue<number>;
  onActivate: () => void;
}) {
  const width = Math.max(1, slideWidth);
  const center = -index * width;
  const scale = useTransform(
    x,
    [center - width, center, center + width],
    [0.96, 1, 0.96]
  );
  const opacity = useTransform(
    x,
    [center - width, center, center + width],
    [0.6, 1, 0.6]
  );

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label={`${slide.label}: ${slide.value}`}
      onClick={onActivate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onActivate();
        }
      }}
      style={{
        width: slideWidth > 0 ? slideWidth : "100%",
        scale,
        opacity,
      }}
      whileTap={{ scale: 0.985 }}
      transition={IOS_SPRING}
      className="flex shrink-0 select-none items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]/40 cursor-pointer"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          {slide.icon}
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">
            {slide.label}
          </p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
            <span
              className={cn(
                "tabular-nums text-lg font-semibold tracking-[-0.015em]",
                slide.accentValue && "text-[var(--accent)]"
              )}
            >
              {slide.value}
            </span>
            {slide.secondaryValue ? (
              <span className="truncate tabular-nums text-[11px] text-[var(--text-muted)]">
                {slide.secondaryValue}
              </span>
            ) : slide.subtitle ? (
              <span className="truncate text-[11px] text-[var(--text-muted)]">
                {slide.subtitle}
              </span>
            ) : null}
          </div>
        </div>
      </div>
      <span className="shrink-0 pr-1 text-[11px] font-medium text-[var(--accent)] md:pr-20">
        {slide.ctaLabel} →
      </span>
    </motion.div>
  );
}

export function MetricCarousel({ slides }: MetricCarouselProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [slideWidth, setSlideWidth] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);

  const activeIdxRef = useRef(0);
  const dragDistanceRef = useRef(0);
  const x = useMotionValue(0);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const nextWidth = el.getBoundingClientRect().width;
      setSlideWidth(nextWidth);
      if (nextWidth > 0) {
        x.set(-activeIdxRef.current * nextWidth);
      }
    };

    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [x]);

  const snapToIndex = (index: number, velocity = 0) => {
    const bounded = Math.max(0, Math.min(slides.length - 1, index));
    activeIdxRef.current = bounded;
    setActiveIdx(bounded);
    if (slideWidth <= 0) return;
    animate(x, -bounded * slideWidth, {
      ...CAROUSEL_SPRING,
      velocity,
    });
  };

  const handleDragStart = () => {
    dragDistanceRef.current = 0;
  };

  const handleDrag = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    dragDistanceRef.current = Math.max(
      dragDistanceRef.current,
      Math.abs(info.offset.x)
    );
  };

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    dragDistanceRef.current = Math.max(
      dragDistanceRef.current,
      Math.abs(info.offset.x)
    );

    const current = activeIdxRef.current;
    let next = current;

    if (info.offset.x < -45 || info.velocity.x < -300) {
      next = Math.min(slides.length - 1, current + 1);
    } else if (info.offset.x > 45 || info.velocity.x > 300) {
      next = Math.max(0, current - 1);
    }

    snapToIndex(next, info.velocity.x);

    window.setTimeout(() => {
      dragDistanceRef.current = 0;
    }, 80);
  };

  const maxDragLeft =
    slideWidth > 0 ? -((slides.length - 1) * slideWidth) : 0;

  return (
    <Card className="min-w-0 overflow-hidden">
      <div
        ref={containerRef}
        aria-label="Key metrics carousel"
        className="relative overflow-hidden"
      >
        <motion.div
          drag="x"
          dragDirectionLock
          dragElastic={0.22}
          dragMomentum={false}
          dragConstraints={{ left: maxDragLeft, right: 0 }}
          onDragStart={handleDragStart}
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          style={{ x }}
          className="flex touch-pan-y cursor-grab active:cursor-grabbing"
        >
          {slides.map((slide, idx) => (
            <MetricSlide
              key={slide.id}
              slide={slide}
              index={idx}
              slideWidth={slideWidth}
              x={x}
              onActivate={() => {
                if (dragDistanceRef.current > 8) return;
                slide.onNavigate();
              }}
            />
          ))}
        </motion.div>

        {/* Subtle Desktop Chevrons */}
        <div className="hidden items-center gap-1 md:flex absolute right-3 top-1/2 z-10 -translate-y-1/2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            transition={IOS_SPRING}
            aria-label="Previous metric"
            onClick={() =>
              snapToIndex((activeIdx + slides.length - 1) % slides.length)
            }
            className="liquid-glass-pill rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            transition={IOS_SPRING}
            aria-label="Next metric"
            onClick={() => snapToIndex((activeIdx + 1) % slides.length)}
            className="liquid-glass-pill rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </motion.button>
        </div>
      </div>

      {/* Smooth Morphing Dot Indicators */}
      <div className="flex items-center justify-center gap-1.5 border-t border-[var(--border-subtle)] py-1.5">
        {slides.map((slide, idx) => {
          const isCurrent = activeIdx === idx;
          return (
            <button
              key={slide.id}
              type="button"
              aria-label={`Show ${slide.label}`}
              onClick={() => snapToIndex(idx)}
              className="flex items-center justify-center py-0.5 cursor-pointer"
            >
              <motion.span
                layout
                transition={DOT_SPRING}
                className={cn(
                  "block h-1.5 rounded-full transition-colors",
                  isCurrent
                    ? "w-4 bg-[var(--accent)]"
                    : "w-1.5 bg-[var(--border-subtle)] hover:bg-[var(--text-muted)]"
                )}
              />
            </button>
          );
        })}
      </div>
    </Card>
  );
}
