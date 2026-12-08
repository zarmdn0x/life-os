import { offsetDaysIso } from "@/lib/utils";

export function computeStreakDays(
  winDates: string[],
  hasCompletedTaskToday: boolean
): number {
  const activeDates = new Set(winDates);
  if (hasCompletedTaskToday) {
    activeDates.add(offsetDaysIso(0));
  }
  let streak = 0;
  for (let i = 0; i < 60; i++) {
    const day = offsetDaysIso(-i);
    if (activeDates.has(day)) {
      streak += 1;
    } else if (i === 0) {
      // Allow yesterday's streak to stay alive before today's first win
      continue;
    } else {
      break;
    }
  }
  return streak;
}
