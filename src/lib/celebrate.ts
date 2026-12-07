import type { ThemeMode } from "@/context/LifeOSContext";

const THEME_CONFETTI_COLORS: Record<ThemeMode, string[]> = {
  sunny: ["#2563EB", "#F59E0B", "#F43F5E", "#60A5FA"],
  "lively-dark": ["#38BDF8", "#FBBF24", "#FB7185", "#93C5FD"],
};

export function fireCelebration(theme: ThemeMode = "sunny"): void {
  if (typeof window === "undefined") return;
  void import("canvas-confetti")
    .then(({ default: confetti }) => {
      void confetti({
        particleCount: 42,
        spread: 58,
        startVelocity: 26,
        gravity: 0.9,
        scalar: 0.85,
        ticks: 160,
        origin: { y: 0.72 },
        colors: THEME_CONFETTI_COLORS[theme],
        disableForReducedMotion: true,
      });
    })
    .catch(() => {
      // ignore canvas issues in headless environments
    });
}
