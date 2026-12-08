import {
  BackupReminderFrequency,
  LifeOSData,
} from "@/types/life-os";
import {
  CLOUD_CONFIG_STORAGE_KEY,
  DATA_STORAGE_KEY,
  FX_RATES_STORAGE_KEY,
  LOCAL_STORAGE_QUOTA_KB,
  ONBOARDING_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from "@/lib/constants";
import { convertFromUsd, isZeroDecimalCurrency } from "@/services/currency";

const SOLACE_STORAGE_KEYS = [
  DATA_STORAGE_KEY,
  THEME_STORAGE_KEY,
  CLOUD_CONFIG_STORAGE_KEY,
  ONBOARDING_STORAGE_KEY,
  FX_RATES_STORAGE_KEY,
];

const ARRAY_FIELDS = [
  "categories",
  "tasks",
  "timeBlocks",
  "jobs",
  "workDeliverables",
  "careerWins",
  "salaryLogs",
  "contentBank",
  "brainDump",
  "wins",
  "projects",
  "vibeLab",
  "expenses",
  "quickLinks",
] as const;

const RECOGNIZED_SIGNATURE_KEYS = [
  "version",
  "tasks",
  "timeBlocks",
  "projects",
  "sprint",
  "categories",
  "profile",
  "expenses",
  "wins",
  "vibeLab",
  "contentBank",
  "quickLinks",
] as const;

export function checkLocalStorageAvailable(): boolean {
  try {
    const testKey = "__solace_storage_probe__";
    localStorage.setItem(testKey, "1");
    const val = localStorage.getItem(testKey);
    localStorage.removeItem(testKey);
    return val === "1";
  } catch {
    return false;
  }
}

export function getSolaceStorageUsageKb(fallbackData?: LifeOSData): number {
  try {
    let totalBytes = 0;
    const seen = new Set<string>();

    for (const key of SOLACE_STORAGE_KEYS) {
      const value = localStorage.getItem(key);
      if (value !== null) {
        seen.add(key);
        totalBytes += new Blob([key, value]).size;
      }
    }

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        !key ||
        seen.has(key) ||
        (!key.startsWith("life-os") && !key.startsWith("solace"))
      ) {
        continue;
      }
      const value = localStorage.getItem(key);
      if (value !== null) {
        totalBytes += new Blob([key, value]).size;
      }
    }

    if (totalBytes > 0) {
      return Math.max(1, Math.round(totalBytes / 1024));
    }
  } catch {
    // Private browsing or restricted storage fallback
  }

  if (fallbackData) {
    try {
      const bytes = new Blob([JSON.stringify(fallbackData)]).size;
      return Math.max(1, Math.round(bytes / 1024));
    } catch {
      return 0;
    }
  }
  return 0;
}

export function formatStorageUsage(kb: number): string {
  const safeKb = Math.max(0, Math.round(kb));
  const quotaMb = Math.round(LOCAL_STORAGE_QUOTA_KB / 1024);
  if (safeKb >= 1024) {
    return `${(safeKb / 1024).toFixed(1)} MB / ${quotaMb} MB`;
  }
  return `${safeKb} KB / ${quotaMb} MB`;
}

export function formatRelativeBackupTime(iso?: string): string {
  if (!iso) return "Not backed up yet";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "Not backed up yet";
  const diffMs = Math.max(0, Date.now() - ms);
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Last backup: Just now";
  if (minutes < 60) return `Last backup: ${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Last backup: ${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `Last backup: ${days}d ago`;
}

export function isBackupReminderDue(
  lastBackupAt: string | undefined,
  frequency: BackupReminderFrequency | undefined,
  isCloudConnected: boolean
): boolean {
  const mode: BackupReminderFrequency = frequency ?? "weekly";
  if (mode === "off" || isCloudConnected) return false;
  if (!lastBackupAt) return true;
  const ms = Date.parse(lastBackupAt);
  if (!Number.isFinite(ms)) return true;
  const thresholdDays = mode === "monthly" ? 30 : 7;
  const elapsedDays = (Date.now() - ms) / (1000 * 60 * 60 * 24);
  return elapsedDays >= thresholdDays;
}

export type BackupValidationResult =
  | {
      ok: true;
      data: Partial<LifeOSData>;
      summary: string;
    }
  | {
      ok: false;
      error: string;
    };

export function validateBackupJson(rawText: string): BackupValidationResult {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: "The selected file is empty." };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: "File is not valid JSON or appears corrupted.",
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      error: "Backup file must contain a Solace workspace object.",
    };
  }

  const record = parsed as Record<string, unknown>;

  const recognizedCount = RECOGNIZED_SIGNATURE_KEYS.filter(
    (k) => k in record
  ).length;
  if (recognizedCount < 2) {
    return {
      ok: false,
      error: "This JSON file does not match a Solace backup structure.",
    };
  }

  if (
    "version" in record &&
    record.version !== undefined &&
    (typeof record.version !== "number" || !Number.isFinite(record.version))
  ) {
    return {
      ok: false,
      error: "Invalid backup version field.",
    };
  }

  for (const field of ARRAY_FIELDS) {
    if (field in record && record[field] !== undefined && !Array.isArray(record[field])) {
      return {
        ok: false,
        error: `Backup field "${field}" is malformed (expected a list).`,
      };
    }
  }

  if (
    "profile" in record &&
    record.profile !== undefined &&
    (typeof record.profile !== "object" ||
      record.profile === null ||
      Array.isArray(record.profile))
  ) {
    return { ok: false, error: 'Backup field "profile" is malformed.' };
  }

  if (
    "sprint" in record &&
    record.sprint !== undefined &&
    (typeof record.sprint !== "object" ||
      record.sprint === null ||
      Array.isArray(record.sprint))
  ) {
    return { ok: false, error: 'Backup field "sprint" is malformed.' };
  }

  if (
    "career" in record &&
    record.career !== undefined &&
    (typeof record.career !== "object" ||
      record.career === null ||
      Array.isArray(record.career))
  ) {
    return { ok: false, error: 'Backup field "career" is malformed.' };
  }

  // Validate categories items if present
  if (Array.isArray(record.categories)) {
    for (const item of record.categories) {
      if (
        !item ||
        typeof item !== "object" ||
        typeof (item as Record<string, unknown>).name !== "string"
      ) {
        return {
          ok: false,
          error: "Backup contains invalid category entries.",
        };
      }
    }
  }

  const data = record as Partial<LifeOSData>;
  const tasksCount = Array.isArray(data.tasks) ? data.tasks.length : 0;
  const projectsCount = Array.isArray(data.projects) ? data.projects.length : 0;
  const winsCount = Array.isArray(data.wins) ? data.wins.length : 0;
  const summary = `${tasksCount} tasks · ${projectsCount} projects · ${winsCount} wins`;

  return { ok: true, data, summary };
}

export function downloadBackupFile(snapshot: LifeOSData): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "solace-backup.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number | undefined): string {
  const raw = value === undefined || value === null ? "" : String(value);
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

interface FinanceCsvRow {
  date: string;
  type: "Income (Sale)" | "Income (Salary)" | "Expense";
  title: string;
  categoryOrPlatform: string;
  status: string;
  qty: number;
  originalAmount: number;
  originalCurrency: string;
  amountUsd: number;
  displayAmount: number;
}

export function buildFinanceCsv(
  data: LifeOSData,
  rates: Record<string, number>
): { csv: string; rowCount: number } {
  const displayCur = data.displayCurrency || "USD";
  const zeroDec = isZeroDecimalCurrency(displayCur);

  const convertDisplay = (usd: number) => {
    const val = convertFromUsd(usd, displayCur, rates);
    return zeroDec ? Math.round(val) : Number(val.toFixed(2));
  };

  const rows: FinanceCsvRow[] = [];

  for (const project of data.projects) {
    for (const sale of project.sales) {
      rows.push({
        date: sale.purchaseDate,
        type: "Income (Sale)",
        title: project.name,
        categoryOrPlatform: sale.platform || project.platform || "Direct",
        status: sale.payoutStatus,
        qty: sale.qty,
        originalAmount: sale.originalAmount ?? sale.amountUsd,
        originalCurrency: sale.originalCurrency ?? "USD",
        amountUsd: Number(sale.amountUsd.toFixed(2)),
        displayAmount: convertDisplay(sale.amountUsd),
      });
    }
  }

  for (const salary of data.salaryLogs ?? []) {
    rows.push({
      date: salary.loggedAt || `${salary.month}-01`,
      type: "Income (Salary)",
      title: `Monthly Salary (${salary.month}) - ${salary.company}`,
      categoryOrPlatform: "Salary",
      status: "Paid Out",
      qty: 1,
      originalAmount: salary.originalAmount,
      originalCurrency: salary.originalCurrency,
      amountUsd: Number(salary.amountUsd.toFixed(2)),
      displayAmount: convertDisplay(salary.amountUsd),
    });
  }

  for (const exp of data.expenses) {
    rows.push({
      date: exp.date,
      type: "Expense",
      title: exp.title,
      categoryOrPlatform: exp.category,
      status: "Recorded",
      qty: 1,
      originalAmount: exp.originalAmount ?? exp.amountUsd,
      originalCurrency: exp.originalCurrency ?? "USD",
      amountUsd: Number((-Math.abs(exp.amountUsd)).toFixed(2)),
      displayAmount: -Math.abs(convertDisplay(exp.amountUsd)),
    });
  }

  rows.sort((a, b) => b.date.localeCompare(a.date));

  const header = [
    "Date",
    "Type",
    "Title",
    "Category / Platform",
    "Status",
    "Qty",
    "Original Amount",
    "Original Currency",
    "Amount (USD)",
    `Amount (${displayCur})`,
  ];

  const lines = [
    header.map(escapeCsvCell).join(","),
    ...rows.map((r) =>
      [
        r.date,
        r.type,
        r.title,
        r.categoryOrPlatform,
        r.status,
        r.qty,
        r.originalAmount,
        r.originalCurrency,
        r.amountUsd,
        r.displayAmount,
      ]
        .map(escapeCsvCell)
        .join(",")
    ),
  ];

  // UTF-8 BOM ensures Excel opens currency/Unicode cleanly offline
  return { csv: `\uFEFF${lines.join("\r\n")}`, rowCount: rows.length };
}

export function downloadFinanceCsv(
  data: LifeOSData,
  rates: Record<string, number>
): number {
  const { csv, rowCount } = buildFinanceCsv(data, rates);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "solace-finance.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return rowCount;
}
