export type TabId =
  | "dashboard"
  | "real-work"
  | "sprint"
  | "projects"
  | "vibe-lab"
  | "finance";

// Any ISO-4217 3-letter currency code supported by open.er-api.com (160+ world currencies)
export type DisplayCurrency = string;
export type InputCurrency = DisplayCurrency;

export interface ExchangeRatesState {
  base: "USD";
  rates: Record<string, number>;
  lastUpdatedAt?: string;
  fetchedDateKey?: string;
  source: "live" | "manual" | "fallback";
}

export type CategoryColorId =
  | "sky"
  | "indigo"
  | "amber"
  | "coral"
  | "rose"
  | "teal"
  | "violet"
  | "slate";

export interface CategoryItem {
  id: string;
  name: string;
  color: CategoryColorId;
}

export type WorkCategory = string;

export type TaskTag = "Priority" | "Sprint" | "Low-Energy";

export interface Task {
  id: string;
  title: string;
  category: WorkCategory;
  time?: string;
  tag: TaskTag;
  completed: boolean;
  createdAt: string;
}

export interface TimeBlock {
  id: string;
  title: string;
  category: WorkCategory;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  notes?: string;
}

// Strictly warm/active stages — NO cold "Applied" stage
export type JobStatus =
  | "HR Reply / Screening"
  | "Test / Assignment"
  | "Interview"
  | "Offer"
  | "Closed";

export type EmploymentStatus = "Actively Interviewing" | "Employed";

export interface CareerRole {
  company: string;
  title: string;
  startDate: string; // YYYY-MM-DD
  monthlySalaryAmount: number; // in salaryCurrency
  salaryCurrency: DisplayCurrency;
}

export interface WorkDeliverable {
  id: string;
  title: string;
  dueDate?: string; // YYYY-MM-DD
  completed: boolean;
  createdAt: string;
}

export interface CareerWin {
  id: string;
  text: string;
  date: string; // YYYY-MM-DD
}

export interface SalaryLog {
  id: string;
  month: string; // YYYY-MM
  company: string;
  amountUsd: number;
  originalCurrency: DisplayCurrency;
  originalAmount: number;
  loggedAt: string;
}

export interface JobOpportunity {
  id: string;
  company: string;
  role: string;
  status: JobStatus;
  nextDate?: string;
  prepNotes: string;
  link?: string;
  updatedAt: string;
}

export type BackupReminderFrequency = "off" | "weekly" | "monthly";

export interface SprintGoalState {
  sprintName: string;
  startDate: string;
  endDate: string;
  productsLabel?: string;
  productsShipped: number;
  productsTarget: number;
  videosLabel?: string;
  videosUploaded: number;
  videosTarget: number;
  focusLabel?: string;
  focusHours: number;
  focusTarget: number;
}

export type ContentStage = "Idea" | "Draft" | "Production" | "Published";

export interface ContentItem {
  id: string;
  title: string;
  contentType?: string;
  stage: ContentStage;
  channel: string;
  notes: string;
  updatedAt: string;
}

export interface BrainDumpItem {
  id: string;
  text: string;
  createdAt: string;
}

export interface WinEntry {
  id: string;
  text: string;
  date: string;
}

export type ProjectCategory = string;

export type ProjectPlatform = string;

export type ProjectStatus = "Idea" | "Build" | "Test" | "Live";

export type PayoutStatus = "Platform Balance" | "Paid Out";

export interface SaleRecord {
  id: string;
  purchaseDate: string;
  platform: ProjectPlatform;
  qty: number;
  amountUsd: number;
  originalCurrency?: InputCurrency;
  originalAmount?: number;
  payoutStatus: PayoutStatus;
  payoutDate?: string;
}

export interface Project {
  id: string;
  name: string;
  category: ProjectCategory;
  platform: ProjectPlatform;
  priceUsd: number;
  originalCurrency?: InputCurrency;
  originalAmount?: number;
  status: ProjectStatus;
  startDate: string;
  targetDate: string;
  liveDate?: string;
  notes?: string;
  sales: SaleRecord[];
}

export type VibeStage =
  | "Concept"
  | "Prototype"
  | "Playable"
  | "Launch"
  | "Monetize";

export type VibeType = string;

export interface VibeMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface DevlogEntry {
  id: string;
  date: string;
  note: string;
  stage?: VibeStage;
}

export interface VibeExperiment {
  id: string;
  name: string;
  type: VibeType;
  stage: VibeStage;
  summary: string;
  milestones: VibeMilestone[];
  devlog: DevlogEntry[];
  promotedProjectId?: string;
}

export interface Expense {
  id: string;
  date: string;
  title: string;
  category: string;
  amountUsd: number;
  originalCurrency?: InputCurrency;
  originalAmount?: number;
}

export interface QuickLink {
  id: string;
  label: string;
  url: string;
  group?: string;
}

export interface UserProfile {
  name: string;
  bio: string;
  avatarUrl?: string;
}

export interface LifeOSData {
  version: number;
  updatedAt: string;
  lastBackupAt?: string;
  backupReminder?: BackupReminderFrequency;
  activePresetId?: string;
  profile: UserProfile;
  categories: CategoryItem[];
  lowEnergyMode: boolean;
  employmentStatus: EmploymentStatus;
  activeCurrencies: DisplayCurrency[];
  displayCurrency: DisplayCurrency;
  idrExchangeRate: number;
  monthlyBudgetUsd: number;
  tasks: Task[];
  timeBlocks: TimeBlock[];
  jobs: JobOpportunity[];
  career: CareerRole;
  workDeliverables: WorkDeliverable[];
  careerWins: CareerWin[];
  salaryLogs: SalaryLog[];
  sprint: SprintGoalState;
  contentBank: ContentItem[];
  brainDump: BrainDumpItem[];
  wins: WinEntry[];
  projects: Project[];
  vibeLab: VibeExperiment[];
  expenses: Expense[];
  quickLinks: QuickLink[];
}

export interface CloudSyncConfig {
  webAppUrl: string;
  secretPin: string;
  lastSyncedAt?: string;
  lastStatus?: "idle" | "success" | "error";
  lastMessage?: string;
}
