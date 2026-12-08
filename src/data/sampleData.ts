import { LifeOSData } from "@/types/life-os";
import { getTodayIso, offsetDaysIso } from "@/lib/utils";
import { DEFAULT_CATEGORIES } from "@/lib/categories";
import {
  DEFAULT_SPRINT_LABELS,
  getStarterPresetById,
  STARTER_PRESETS,
  StarterPresetId,
} from "@/data/presets";

export function createSampleData(presetId: StarterPresetId = "indie-maker"): LifeOSData {
  const preset = getStarterPresetById(presetId) ?? STARTER_PRESETS[1];
  const sample = preset.buildSample();

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    backupReminder: "weekly",
    activePresetId: preset.id,
    profile: {
      name: "",
      bio: "",
    },
    categories: preset.categories.map((c) => ({ ...c })),
    lowEnergyMode: false,
    employmentStatus: sample.employmentStatus,
    activeCurrencies: ["USD", "SGD", "EUR", "IDR"],
    displayCurrency: "USD",
    idrExchangeRate: 16200,
    monthlyBudgetUsd: sample.monthlyBudgetUsd,
    tasks: sample.tasks,
    timeBlocks: sample.timeBlocks,
    jobs: sample.jobs,
    career: sample.career,
    workDeliverables: sample.workDeliverables,
    careerWins: sample.careerWins,
    salaryLogs: [],
    sprint: {
      sprintName: preset.sprintDefaults.sprintName,
      startDate: offsetDaysIso(-3),
      endDate: offsetDaysIso(3),
      productsLabel: preset.sprintDefaults.productsLabel,
      productsShipped: sample.sprintValues.productsShipped,
      productsTarget: preset.sprintDefaults.productsTarget,
      videosLabel: preset.sprintDefaults.videosLabel,
      videosUploaded: sample.sprintValues.videosUploaded,
      videosTarget: preset.sprintDefaults.videosTarget,
      focusLabel: preset.sprintDefaults.focusLabel,
      focusHours: sample.sprintValues.focusHours,
      focusTarget: preset.sprintDefaults.focusTarget,
    },
    contentBank: sample.contentBank,
    brainDump: sample.brainDump,
    wins: sample.wins,
    projects: sample.projects,
    vibeLab: sample.vibeLab,
    expenses: sample.expenses,
    quickLinks: preset.quickLinks.map((l) => ({ ...l })),
  };
}

export function createEmptyData(): LifeOSData {
  const today = getTodayIso();
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    backupReminder: "weekly",
    profile: {
      name: "",
      bio: "",
    },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    lowEnergyMode: false,
    employmentStatus: "Actively Interviewing",
    activeCurrencies: ["USD", "SGD", "EUR", "IDR"],
    displayCurrency: "USD",
    idrExchangeRate: 16200,
    monthlyBudgetUsd: 250,
    tasks: [],
    timeBlocks: [],
    jobs: [],
    career: {
      company: "",
      title: "",
      startDate: "",
      monthlySalaryAmount: 0,
      salaryCurrency: "USD",
    },
    workDeliverables: [],
    careerWins: [],
    salaryLogs: [],
    sprint: {
      sprintName: "7-Day Sprint",
      startDate: today,
      endDate: offsetDaysIso(6),
      productsLabel: DEFAULT_SPRINT_LABELS.productsLabel,
      productsShipped: 0,
      productsTarget: 3,
      videosLabel: DEFAULT_SPRINT_LABELS.videosLabel,
      videosUploaded: 0,
      videosTarget: 2,
      focusLabel: DEFAULT_SPRINT_LABELS.focusLabel,
      focusHours: 0,
      focusTarget: 14,
    },
    contentBank: [],
    brainDump: [],
    wins: [],
    projects: [],
    vibeLab: [],
    expenses: [],
    quickLinks: [],
  };
}
