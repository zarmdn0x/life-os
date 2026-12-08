import {
  BrainDumpItem,
  CareerRole,
  CareerWin,
  CategoryItem,
  ContentItem,
  EmploymentStatus,
  Expense,
  JobOpportunity,
  Project,
  QuickLink,
  SprintGoalState,
  Task,
  TimeBlock,
  VibeExperiment,
  WinEntry,
  WorkDeliverable,
} from "@/types/life-os";
import { getTodayIso, offsetDaysIso, offsetMonthsIso } from "@/lib/utils";

export type StarterPresetId =
  | "freelance-designer"
  | "indie-maker"
  | "solo-consultant"
  | "content-creator"
  | "day-job-side-hustle"
  | "student-academic"
  | "personal-minimalist";

export interface PresetSamplePayload {
  employmentStatus: EmploymentStatus;
  monthlyBudgetUsd: number;
  tasks: Task[];
  timeBlocks: TimeBlock[];
  jobs: JobOpportunity[];
  career: CareerRole;
  workDeliverables: WorkDeliverable[];
  careerWins: CareerWin[];
  sprintValues: Pick<
    SprintGoalState,
    "productsShipped" | "videosUploaded" | "focusHours"
  >;
  contentBank: ContentItem[];
  brainDump: BrainDumpItem[];
  wins: WinEntry[];
  projects: Project[];
  vibeLab: VibeExperiment[];
  expenses: Expense[];
}

export interface StarterPreset {
  id: StarterPresetId;
  name: string;
  tagline: string;
  categories: CategoryItem[];
  sprintDefaults: {
    sprintName: string;
    productsLabel: string;
    productsTarget: number;
    videosLabel: string;
    videosTarget: number;
    focusLabel: string;
    focusTarget: number;
  };
  quickLinks: QuickLink[];
  buildSample: () => PresetSamplePayload;
}

export const SAMPLE_ID_PREFIX = "smp_";

export const DEFAULT_SPRINT_LABELS = {
  productsLabel: "Key Deliverables",
  videosLabel: "Creative Output",
  focusLabel: "Deep Focus Hours",
} as const;

export const STARTER_PRESETS: StarterPreset[] = [
  {
    id: "freelance-designer",
    name: "Freelance Designer / Creative",
    tagline: "Client sprints, portfolio polish, invoices, and creative calm",
    categories: [
      { id: "cat_client_work", name: "Client Work", color: "sky" },
      { id: "cat_portfolio", name: "Portfolio", color: "indigo" },
      { id: "cat_admin", name: "Admin", color: "amber" },
      { id: "cat_personal", name: "Personal", color: "slate" },
    ],
    sprintDefaults: {
      sprintName: "Weekly Studio Sprint",
      productsLabel: "Client Deliverables",
      productsTarget: 3,
      videosLabel: "Portfolio Shots",
      videosTarget: 2,
      focusLabel: "Studio Focus Hours",
      focusTarget: 16,
    },
    quickLinks: [
      { id: "lnk_fd_1", label: "Figma", url: "https://www.figma.com", group: "Design" },
      { id: "lnk_fd_2", label: "Dribbble", url: "https://dribbble.com", group: "Showcase" },
      { id: "lnk_fd_3", label: "Behance", url: "https://www.behance.net", group: "Portfolio" },
      { id: "lnk_fd_4", label: "Stripe", url: "https://dashboard.stripe.com", group: "Billing" },
    ],
    buildSample: () => {
      const today = getTodayIso();
      return {
        employmentStatus: "Actively Interviewing",
        monthlyBudgetUsd: 220,
        tasks: [
          {
            id: "smp_tsk_1",
            title: "Deliver brand identity presentation deck for Atelier Mono",
            category: "Client Work",
            time: "10:00",
            tag: "Priority",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_2",
            title: "Export responsive hero mockups and component tokens",
            category: "Client Work",
            time: "13:30",
            tag: "Sprint",
            completed: true,
            createdAt: today,
          },
          {
            id: "smp_tsk_3",
            title: "Publish fintech mobile app case study on Behance",
            category: "Portfolio",
            time: "16:00",
            tag: "Sprint",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_4",
            title: "Send milestone #2 invoice and update retainer log",
            category: "Admin",
            tag: "Low-Energy",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_5",
            title: "Evening walk and sketchbook session",
            category: "Personal",
            tag: "Low-Energy",
            completed: false,
            createdAt: today,
          },
        ],
        timeBlocks: [
          {
            id: "smp_blk_1",
            title: "Deep Design: Homepage Visual Exploration",
            category: "Client Work",
            startTime: "09:30",
            endTime: "12:00",
            notes: "Explore 2 typography pairings and light/dark surfaces",
          },
          {
            id: "smp_blk_2",
            title: "Portfolio Case Study Layout & Copy",
            category: "Portfolio",
            startTime: "14:00",
            endTime: "15:30",
            notes: "Keep narrative concise: challenge, process, impact",
          },
          {
            id: "smp_blk_3",
            title: "Client Emails, Quotes & Bookkeeping",
            category: "Admin",
            startTime: "16:00",
            endTime: "17:00",
          },
        ],
        jobs: [
          {
            id: "smp_job_1",
            company: "Lumen Studio",
            role: "Contract Senior Brand Designer",
            status: "Interview",
            nextDate: offsetDaysIso(2),
            prepNotes: "Walk through 2 recent visual identity systems and Figma token handoffs.",
            updatedAt: today,
          },
          {
            id: "smp_job_2",
            company: "Verve Commerce",
            role: "Product Design Retainer (20h/wk)",
            status: "Offer",
            nextDate: offsetDaysIso(4),
            prepNotes: "Review scope boundaries and monthly retainer schedule.",
            updatedAt: offsetDaysIso(-1),
          },
        ],
        career: {
          company: "",
          title: "",
          startDate: "",
          monthlySalaryAmount: 0,
          salaryCurrency: "USD",
        },
        workDeliverables: [],
        careerWins: [],
        sprintValues: {
          productsShipped: 2,
          videosUploaded: 1,
          focusHours: 10.5,
        },
        contentBank: [
          {
            id: "smp_cnt_1",
            title: "Before & After: Simplifying a SaaS Pricing Page",
            contentType: "Post",
            stage: "Draft",
            channel: "Dribbble",
            notes: "Include 4 annotated slides showing spacing improvements.",
            updatedAt: today,
          },
          {
            id: "smp_cnt_2",
            title: "Minimal Editorial Grid System Case Study",
            contentType: "Article",
            stage: "Published",
            channel: "Behance",
            notes: "Featured in UI/UX curation gallery.",
            updatedAt: offsetDaysIso(-3),
          },
        ],
        brainDump: [
          {
            id: "smp_dmp_1",
            text: "Package reusable Figma pitch deck template for creative directors",
            createdAt: today,
          },
          {
            id: "smp_dmp_2",
            text: "Create a 1-page client onboarding questionnaire PDF",
            createdAt: offsetDaysIso(-1),
          },
        ],
        wins: [
          {
            id: "smp_win_1",
            text: "Client approved homepage direction on first round with zero major revisions",
            date: today,
          },
          {
            id: "smp_win_2",
            text: "Signed a 3-month design systems retainer",
            date: offsetDaysIso(-2),
          },
        ],
        projects: [
          {
            id: "smp_prj_1",
            name: "Atelier Mono Brand Refresh",
            category: "Freelance",
            platform: "Stripe",
            priceUsd: 1800,
            status: "Live",
            startDate: offsetMonthsIso(-2, 5),
            targetDate: offsetMonthsIso(-1, 20),
            liveDate: offsetMonthsIso(-1, 22),
            notes: "Full identity, typography scale, and web guidelines.",
            sales: [
              {
                id: "smp_sal_1",
                purchaseDate: offsetMonthsIso(-1, 22),
                platform: "Stripe",
                qty: 1,
                amountUsd: 1800,
                payoutStatus: "Paid Out",
                payoutDate: offsetMonthsIso(-1, 25),
              },
            ],
          },
          {
            id: "smp_prj_2",
            name: "Editorial UI Kit for Figma",
            category: "Digital Product",
            platform: "Direct",
            priceUsd: 39,
            status: "Live",
            startDate: offsetMonthsIso(-3, 10),
            targetDate: offsetMonthsIso(-2, 10),
            liveDate: offsetMonthsIso(-2, 12),
            notes: "Clean monochrome & warm neutral UI components.",
            sales: [
              {
                id: "smp_sal_2",
                purchaseDate: offsetDaysIso(-5),
                platform: "Direct",
                qty: 6,
                amountUsd: 234,
                payoutStatus: "Platform Balance",
              },
            ],
          },
        ],
        vibeLab: [
          {
            id: "smp_vib_1",
            name: "Type Scale Pairing Sandbox",
            type: "Design Tool",
            stage: "Prototype",
            summary: "Interactive specimen sheet to preview editorial font pairings in real time.",
            milestones: [
              { id: "smp_vbm_1", title: "Curate 12 classic font pairs", completed: true },
              { id: "smp_vbm_2", title: "Add CSS token export button", completed: false },
            ],
            devlog: [
              {
                id: "smp_log_1",
                date: offsetDaysIso(-2),
                stage: "Prototype",
                note: "Built modular scale ratio slider with live contrast badges.",
              },
            ],
          },
        ],
        expenses: [
          {
            id: "smp_exp_1",
            date: offsetDaysIso(-8),
            title: "Figma Professional Plan",
            category: "Software",
            amountUsd: 15,
          },
          {
            id: "smp_exp_2",
            date: offsetMonthsIso(-1, 14),
            title: "Commercial Display Font License",
            category: "Assets",
            amountUsd: 49,
          },
        ],
      };
    },
  },

  {
    id: "indie-maker",
    name: "Indie Maker / Solo Dev",
    tagline: "Build, ship, and grow independent software products",
    categories: [
      { id: "cat_product", name: "Product", color: "indigo" },
      { id: "cat_growth", name: "Growth", color: "amber" },
      { id: "cat_engineering", name: "Engineering", color: "sky" },
      { id: "cat_personal", name: "Personal", color: "slate" },
    ],
    sprintDefaults: {
      sprintName: "7-Day Shipping Sprint",
      productsLabel: "Features Shipped",
      productsTarget: 3,
      videosLabel: "Growth Updates",
      videosTarget: 2,
      focusLabel: "Deep Build Hours",
      focusTarget: 18,
    },
    quickLinks: [
      { id: "lnk_im_1", label: "GitHub", url: "https://github.com", group: "Code" },
      { id: "lnk_im_2", label: "Gumroad", url: "https://app.gumroad.com/dashboard", group: "Storefront" },
      { id: "lnk_im_3", label: "Analytics", url: "https://analytics.google.com", group: "Growth" },
      { id: "lnk_im_4", label: "Linear", url: "https://linear.app", group: "Planning" },
    ],
    buildSample: () => {
      const today = getTodayIso();
      return {
        employmentStatus: "Actively Interviewing",
        monthlyBudgetUsd: 200,
        tasks: [
          {
            id: "smp_tsk_1",
            title: "Ship CSV export and keyboard navigation polish for v1.3 release",
            category: "Engineering",
            time: "09:30",
            tag: "Priority",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_2",
            title: "Update landing page pricing FAQ and product screenshots",
            category: "Product",
            time: "13:00",
            tag: "Sprint",
            completed: true,
            createdAt: today,
          },
          {
            id: "smp_tsk_3",
            title: "Write changelog announcement for mailing list subscribers",
            category: "Growth",
            time: "15:30",
            tag: "Sprint",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_4",
            title: "Triage 3 customer feedback emails and tag feature requests",
            category: "Product",
            tag: "Low-Energy",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_5",
            title: "30-minute run & screen-free evening cooldown",
            category: "Personal",
            tag: "Low-Energy",
            completed: false,
            createdAt: today,
          },
        ],
        timeBlocks: [
          {
            id: "smp_blk_1",
            title: "Core Feature Build & Unit Tests",
            category: "Engineering",
            startTime: "09:00",
            endTime: "11:30",
            notes: "Focus on zero-regression state updates",
          },
          {
            id: "smp_blk_2",
            title: "Product Onboarding & UX Review",
            category: "Product",
            startTime: "13:00",
            endTime: "14:30",
          },
          {
            id: "smp_blk_3",
            title: "Launch Post & Community Replies",
            category: "Growth",
            startTime: "15:00",
            endTime: "16:30",
          },
        ],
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
        sprintValues: {
          productsShipped: 2,
          videosUploaded: 1,
          focusHours: 12,
        },
        contentBank: [
          {
            id: "smp_cnt_1",
            title: "How Local-First Architecture Cut Our Server Costs to Zero",
            contentType: "Article",
            stage: "Draft",
            channel: "Blog",
            notes: "Include architecture diagram and bundle size numbers.",
            updatedAt: today,
          },
          {
            id: "smp_cnt_2",
            title: "Release Notes: Version 1.3 Walkthrough",
            contentType: "Video",
            stage: "Published",
            channel: "YouTube",
            notes: "90-second screen recording demo.",
            updatedAt: offsetDaysIso(-2),
          },
        ],
        brainDump: [
          {
            id: "smp_dmp_1",
            text: "Build a lightweight SVG badge generator micro-tool for open source repos",
            createdAt: today,
          },
          {
            id: "smp_dmp_2",
            text: "Add interactive playground demo on homepage before pricing section",
            createdAt: offsetDaysIso(-1),
          },
        ],
        wins: [
          {
            id: "smp_win_1",
            text: "Crossed 150 total customers with 100% organic traffic",
            date: today,
          },
          {
            id: "smp_win_2",
            text: "Reduced initial bundle size by 38% via lazy tab loading",
            date: offsetDaysIso(-1),
          },
        ],
        projects: [
          {
            id: "smp_prj_1",
            name: "PulseMetrics Starter Kit",
            category: "Digital Product",
            platform: "Gumroad",
            priceUsd: 29,
            status: "Live",
            startDate: offsetMonthsIso(-3, 5),
            targetDate: offsetMonthsIso(-2, 10),
            liveDate: offsetMonthsIso(-2, 12),
            notes: "Minimal analytics dashboard boilerplate for solo builders.",
            sales: [
              {
                id: "smp_sal_1",
                purchaseDate: offsetMonthsIso(-1, 16),
                platform: "Gumroad",
                qty: 8,
                amountUsd: 232,
                payoutStatus: "Paid Out",
                payoutDate: offsetMonthsIso(0, 1),
              },
              {
                id: "smp_sal_2",
                purchaseDate: offsetDaysIso(-3),
                platform: "Gumroad",
                qty: 5,
                amountUsd: 145,
                payoutStatus: "Platform Balance",
              },
            ],
          },
          {
            id: "smp_prj_2",
            name: "InvoiceMD Micro-App",
            category: "SaaS",
            platform: "Direct",
            priceUsd: 15,
            status: "Test",
            startDate: offsetDaysIso(-18),
            targetDate: offsetDaysIso(6),
            notes: "Keyboard-first markdown invoice generator.",
            sales: [],
          },
        ],
        vibeLab: [
          {
            id: "smp_vib_1",
            name: "SnapSpec Token Inspector",
            type: "Web App",
            stage: "Playable",
            summary: "Paste CSS variables and generate printable design token spec sheets.",
            milestones: [
              { id: "smp_vbm_1", title: "CSS custom property parser", completed: true },
              { id: "smp_vbm_2", title: "WCAG contrast matrix view", completed: false },
            ],
            devlog: [
              {
                id: "smp_log_1",
                date: offsetDaysIso(-1),
                stage: "Playable",
                note: "Added dark mode preview toggle and copy-to-clipboard buttons.",
              },
            ],
          },
        ],
        expenses: [
          {
            id: "smp_exp_1",
            date: offsetMonthsIso(-1, 6),
            title: "Domain Renewal (.dev)",
            category: "Infrastructure",
            amountUsd: 16,
          },
          {
            id: "smp_exp_2",
            date: offsetDaysIso(-4),
            title: "Cloud Hosting & Edge Bandwidth",
            category: "Infrastructure",
            amountUsd: 20,
          },
        ],
      };
    },
  },

  {
    id: "solo-consultant",
    name: "Solo Business / Consultant",
    tagline: "Client engagements, pipeline, proposals, and operations",
    categories: [
      { id: "cat_clients", name: "Clients", color: "sky" },
      { id: "cat_sales", name: "Sales", color: "teal" },
      { id: "cat_operations", name: "Operations", color: "amber" },
      { id: "cat_personal", name: "Personal", color: "slate" },
    ],
    sprintDefaults: {
      sprintName: "Weekly Practice Sprint",
      productsLabel: "Client Deliverables",
      productsTarget: 4,
      videosLabel: "Proposals Sent",
      videosTarget: 3,
      focusLabel: "Billable Focus Hours",
      focusTarget: 20,
    },
    quickLinks: [
      { id: "lnk_sc_1", label: "Calendar", url: "https://calendar.google.com", group: "Schedule" },
      { id: "lnk_sc_2", label: "Invoices", url: "https://dashboard.stripe.com/invoices", group: "Billing" },
      { id: "lnk_sc_3", label: "CRM", url: "https://www.notion.so", group: "Clients" },
      { id: "lnk_sc_4", label: "Drive", url: "https://drive.google.com", group: "Docs" },
    ],
    buildSample: () => {
      const today = getTodayIso();
      return {
        employmentStatus: "Actively Interviewing",
        monthlyBudgetUsd: 300,
        tasks: [
          {
            id: "smp_tsk_1",
            title: "Prepare Q2 roadmap workshop slides for Meridian Advisory",
            category: "Clients",
            time: "09:30",
            tag: "Priority",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_2",
            title: "Follow up on discovery call with tailored 2-tier proposal",
            category: "Sales",
            time: "13:00",
            tag: "Sprint",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_3",
            title: "Reconcile monthly contractor invoices and tax reserve transfer",
            category: "Operations",
            tag: "Low-Energy",
            completed: true,
            createdAt: today,
          },
          {
            id: "smp_tsk_4",
            title: "Block 2 hours next Friday for quarterly personal review",
            category: "Personal",
            tag: "Low-Energy",
            completed: false,
            createdAt: today,
          },
        ],
        timeBlocks: [
          {
            id: "smp_blk_1",
            title: "Client Strategy Audit & Recommendations Memo",
            category: "Clients",
            startTime: "09:00",
            endTime: "11:30",
          },
          {
            id: "smp_blk_2",
            title: "Discovery Call & Proposal Drafting",
            category: "Sales",
            startTime: "13:30",
            endTime: "15:00",
          },
          {
            id: "smp_blk_3",
            title: "Admin, Invoicing & CRM Hygiene",
            category: "Operations",
            startTime: "16:00",
            endTime: "17:00",
          },
        ],
        jobs: [
          {
            id: "smp_job_1",
            company: "Meridian Advisory",
            role: "Fractional Operations Lead (Q2 Retainer)",
            status: "Interview",
            nextDate: offsetDaysIso(3),
            prepNotes: "Align on 6-week onboarding KPIs and weekly executive sync cadence.",
            updatedAt: today,
          },
        ],
        career: {
          company: "",
          title: "",
          startDate: "",
          monthlySalaryAmount: 0,
          salaryCurrency: "USD",
        },
        workDeliverables: [],
        careerWins: [],
        sprintValues: {
          productsShipped: 2,
          videosUploaded: 2,
          focusHours: 14,
        },
        contentBank: [
          {
            id: "smp_cnt_1",
            title: "3 Bottlenecks That Stall Growing 10-Person Teams",
            contentType: "Article",
            stage: "Draft",
            channel: "LinkedIn",
            notes: "Share anonymized lessons from recent advisory audit.",
            updatedAt: today,
          },
        ],
        brainDump: [
          {
            id: "smp_dmp_1",
            text: "Turn recurring onboarding checklist into a fixed-scope 2-week diagnostic offer",
            createdAt: today,
          },
        ],
        wins: [
          {
            id: "smp_win_1",
            text: "Renewed existing advisory client for another 6-month term",
            date: today,
          },
        ],
        projects: [
          {
            id: "smp_prj_1",
            name: "Operations Diagnostic Retainer",
            category: "Freelance",
            platform: "Direct",
            priceUsd: 2500,
            status: "Live",
            startDate: offsetMonthsIso(-2, 1),
            targetDate: offsetMonthsIso(0, 28),
            liveDate: offsetMonthsIso(-2, 3),
            notes: "Monthly advisory + async Slack support.",
            sales: [
              {
                id: "smp_sal_1",
                purchaseDate: offsetMonthsIso(-1, 5),
                platform: "Direct",
                qty: 1,
                amountUsd: 2500,
                payoutStatus: "Paid Out",
                payoutDate: offsetMonthsIso(-1, 6),
              },
            ],
          },
        ],
        vibeLab: [
          {
            id: "smp_vib_1",
            name: "Client Readiness Scorecard",
            type: "Web App",
            stage: "Concept",
            summary: "Self-serve 5-minute diagnostic quiz for prospective consulting clients.",
            milestones: [
              { id: "smp_vbm_1", title: "Draft 10 scoring questions", completed: true },
            ],
            devlog: [
              {
                id: "smp_log_1",
                date: offsetDaysIso(-2),
                stage: "Concept",
                note: "Outlined 3 maturity tiers and automated summary email.",
              },
            ],
          },
        ],
        expenses: [
          {
            id: "smp_exp_1",
            date: offsetDaysIso(-5),
            title: "Workspace Suite & Video Conferencing",
            category: "Operations",
            amountUsd: 28,
          },
          {
            id: "smp_exp_2",
            date: offsetMonthsIso(-1, 10),
            title: "Accounting & Bookkeeping Software",
            category: "Operations",
            amountUsd: 35,
          },
        ],
      };
    },
  },

  {
    id: "content-creator",
    name: "Content Creator / Writer",
    tagline: "Editorial calendar, writing flow, video/audio production, and sponsors",
    categories: [
      { id: "cat_writing", name: "Writing", color: "indigo" },
      { id: "cat_video_audio", name: "Video/Audio", color: "coral" },
      { id: "cat_sponsors", name: "Sponsors", color: "amber" },
      { id: "cat_personal", name: "Personal", color: "slate" },
    ],
    sprintDefaults: {
      sprintName: "Weekly Publishing Sprint",
      productsLabel: "Articles / Issues",
      productsTarget: 2,
      videosLabel: "Videos / Episodes",
      videosTarget: 2,
      focusLabel: "Studio Focus Hours",
      focusTarget: 15,
    },
    quickLinks: [
      { id: "lnk_cc_1", label: "YouTube Studio", url: "https://studio.youtube.com", group: "Video" },
      { id: "lnk_cc_2", label: "Substack", url: "https://substack.com/publish", group: "Writing" },
      { id: "lnk_cc_3", label: "Analytics", url: "https://analytics.google.com", group: "Metrics" },
      { id: "lnk_cc_4", label: "Notion", url: "https://www.notion.so", group: "Drafts" },
    ],
    buildSample: () => {
      const today = getTodayIso();
      return {
        employmentStatus: "Actively Interviewing",
        monthlyBudgetUsd: 180,
        tasks: [
          {
            id: "smp_tsk_1",
            title: "Edit and finalize Issue #42 newsletter essay before Thursday send",
            category: "Writing",
            time: "09:00",
            tag: "Priority",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_2",
            title: "Record voiceover and mix intro audio for Episode 18",
            category: "Video/Audio",
            time: "13:30",
            tag: "Sprint",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_3",
            title: "Send draft sponsor read copy to partner contact for approval",
            category: "Sponsors",
            time: "16:00",
            tag: "Low-Energy",
            completed: true,
            createdAt: today,
          },
          {
            id: "smp_tsk_4",
            title: "Read 25 pages for weekend research notes",
            category: "Personal",
            tag: "Low-Energy",
            completed: false,
            createdAt: today,
          },
        ],
        timeBlocks: [
          {
            id: "smp_blk_1",
            title: "Uninterrupted Writing & Editing Block",
            category: "Writing",
            startTime: "08:30",
            endTime: "11:00",
            notes: "Phone in another room; finish first full draft",
          },
          {
            id: "smp_blk_2",
            title: "Recording, Rough Cut & Thumbnail Test",
            category: "Video/Audio",
            startTime: "13:30",
            endTime: "15:30",
          },
          {
            id: "smp_blk_3",
            title: "Sponsor Outreach & Media Kit Update",
            category: "Sponsors",
            startTime: "16:00",
            endTime: "17:00",
          },
        ],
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
        sprintValues: {
          productsShipped: 1,
          videosUploaded: 1,
          focusHours: 9.5,
        },
        contentBank: [
          {
            id: "smp_cnt_1",
            title: "Building a Calm Creative Routine Without Burnout",
            contentType: "Article",
            stage: "Draft",
            channel: "Substack",
            notes: "Tighten opening story and add 3 practical takeaways.",
            updatedAt: today,
          },
          {
            id: "smp_cnt_2",
            title: "My Minimal Desk Audio Setup Under $200",
            contentType: "Video",
            stage: "Production",
            channel: "YouTube",
            notes: "A-roll finished; add acoustic comparison clips.",
            updatedAt: offsetDaysIso(-1),
          },
          {
            id: "smp_cnt_3",
            title: "Why Consistency Beats Viral Spikes Over 12 Months",
            contentType: "Article",
            stage: "Published",
            channel: "Substack",
            notes: "48% open rate and 32 reader replies.",
            updatedAt: offsetDaysIso(-4),
          },
        ],
        brainDump: [
          {
            id: "smp_dmp_1",
            text: "Compile top 10 essays of the year into a free reader PDF guide",
            createdAt: today,
          },
        ],
        wins: [
          {
            id: "smp_win_1",
            text: "Booked 2 newsletter sponsor slots for next month",
            date: today,
          },
          {
            id: "smp_win_2",
            text: "Published 8 weekly issues in a row without missing a Thursday",
            date: offsetDaysIso(-3),
          },
        ],
        projects: [
          {
            id: "smp_prj_1",
            name: "Weekly Newsletter Sponsorships",
            category: "Content Channel",
            platform: "Substack",
            priceUsd: 350,
            status: "Live",
            startDate: offsetMonthsIso(-3, 1),
            targetDate: offsetMonthsIso(0, 28),
            liveDate: offsetMonthsIso(-3, 5),
            notes: "1 primary slot per Thursday edition.",
            sales: [
              {
                id: "smp_sal_1",
                purchaseDate: offsetMonthsIso(-1, 12),
                platform: "Substack",
                qty: 2,
                amountUsd: 700,
                payoutStatus: "Paid Out",
                payoutDate: offsetMonthsIso(-1, 15),
              },
              {
                id: "smp_sal_2",
                purchaseDate: offsetDaysIso(-2),
                platform: "Substack",
                qty: 1,
                amountUsd: 350,
                payoutStatus: "Platform Balance",
              },
            ],
          },
        ],
        vibeLab: [
          {
            id: "smp_vib_1",
            name: "Headline & Hook Swipe Archive",
            type: "Side Project",
            stage: "Prototype",
            summary: "Personal searchable library of strong essay openings and video titles.",
            milestones: [
              { id: "smp_vbm_1", title: "Tag 40 favorite openings by tone", completed: true },
            ],
            devlog: [
              {
                id: "smp_log_1",
                date: offsetDaysIso(-2),
                stage: "Prototype",
                note: "Organized swipe notes into curiosity, contrast, and story categories.",
              },
            ],
          },
        ],
        expenses: [
          {
            id: "smp_exp_1",
            date: offsetDaysIso(-6),
            title: "Audio Editing & Transcription Suite",
            category: "Production",
            amountUsd: 24,
          },
          {
            id: "smp_exp_2",
            date: offsetMonthsIso(-1, 18),
            title: "Music & SFX Library Subscription",
            category: "Assets",
            amountUsd: 19,
          },
        ],
      };
    },
  },

  {
    id: "day-job-side-hustle",
    name: "9-to-5 + Side Hustle",
    tagline: "Balance your career, interviews, and sustainable after-hours building",
    categories: [
      { id: "cat_day_job", name: "Day Job", color: "sky" },
      { id: "cat_interviews", name: "Interviews", color: "violet" },
      { id: "cat_side_project", name: "Side Project", color: "indigo" },
      { id: "cat_personal", name: "Personal", color: "slate" },
    ],
    sprintDefaults: {
      sprintName: "Balanced 7-Day Sprint",
      productsLabel: "Side Milestones",
      productsTarget: 2,
      videosLabel: "Prep / Outreach",
      videosTarget: 3,
      focusLabel: "After-Hours Focus",
      focusTarget: 10,
    },
    quickLinks: [
      { id: "lnk_sh_1", label: "LinkedIn", url: "https://www.linkedin.com", group: "Career" },
      { id: "lnk_sh_2", label: "GitHub", url: "https://github.com", group: "Side Build" },
      { id: "lnk_sh_3", label: "Calendar", url: "https://calendar.google.com", group: "Schedule" },
      { id: "lnk_sh_4", label: "Drive", url: "https://drive.google.com", group: "Docs" },
    ],
    buildSample: () => {
      const today = getTodayIso();
      return {
        employmentStatus: "Employed",
        monthlyBudgetUsd: 150,
        tasks: [
          {
            id: "smp_tsk_1",
            title: "Wrap up Q1 feature spec review before afternoon standup",
            category: "Day Job",
            time: "10:00",
            tag: "Priority",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_2",
            title: "Practice 2 behavioral stories for upcoming panel interview",
            category: "Interviews",
            time: "18:30",
            tag: "Sprint",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_3",
            title: "Polish landing page copy for weekend side project MVP",
            category: "Side Project",
            time: "20:00",
            tag: "Sprint",
            completed: true,
            createdAt: today,
          },
          {
            id: "smp_tsk_4",
            title: "Stretch & prepare lunch for tomorrow",
            category: "Personal",
            tag: "Low-Energy",
            completed: false,
            createdAt: today,
          },
        ],
        timeBlocks: [
          {
            id: "smp_blk_1",
            title: "Day Job Deep Focus Block",
            category: "Day Job",
            startTime: "09:30",
            endTime: "12:00",
          },
          {
            id: "smp_blk_2",
            title: "Decompress, Dinner & Walk",
            category: "Personal",
            startTime: "18:00",
            endTime: "19:30",
          },
          {
            id: "smp_blk_3",
            title: "Side Project Build Session (Low-Pressure)",
            category: "Side Project",
            startTime: "20:00",
            endTime: "21:15",
            notes: "Stop strictly at 21:15 to protect sleep",
          },
        ],
        jobs: [
          {
            id: "smp_job_1",
            company: "Summit Systems",
            role: "Senior Product Engineer",
            status: "Interview",
            nextDate: offsetDaysIso(3),
            prepNotes: "Review system architecture tradeoffs and cross-team impact stories.",
            updatedAt: today,
          },
          {
            id: "smp_job_2",
            company: "Clarity Labs",
            role: "Staff Frontend Engineer",
            status: "HR Reply / Screening",
            nextDate: offsetDaysIso(5),
            prepNotes: "Confirm remote flexibility and team roadmap.",
            updatedAt: offsetDaysIso(-1),
          },
        ],
        career: {
          company: "Bluepine Tech",
          title: "Product Engineer",
          startDate: offsetMonthsIso(-8, 1),
          monthlySalaryAmount: 4200,
          salaryCurrency: "USD",
        },
        workDeliverables: [
          {
            id: "smp_wdl_1",
            title: "Ship onboarding checklist update behind feature flag",
            dueDate: offsetDaysIso(2),
            completed: false,
            createdAt: offsetDaysIso(-2),
          },
          {
            id: "smp_wdl_2",
            title: "Document API rate-limit guidelines for the team",
            completed: true,
            createdAt: offsetDaysIso(-4),
          },
        ],
        careerWins: [
          {
            id: "smp_cwn_1",
            text: "Cut dashboard page load time by 45% through route code splitting",
            date: offsetDaysIso(-5),
          },
        ],
        sprintValues: {
          productsShipped: 1,
          videosUploaded: 2,
          focusHours: 6.5,
        },
        contentBank: [
          {
            id: "smp_cnt_1",
            title: "How I Ship Side Projects in 5 Hours a Week",
            contentType: "Post",
            stage: "Idea",
            channel: "LinkedIn",
            notes: "Focus on realistic energy management, not hustle.",
            updatedAt: today,
          },
        ],
        brainDump: [
          {
            id: "smp_dmp_1",
            text: "Build a clean resume bullet points tracker for annual reviews",
            createdAt: today,
          },
        ],
        wins: [
          {
            id: "smp_win_1",
            text: "Logged 3 focused evening side-project sessions without burning out",
            date: today,
          },
        ],
        projects: [
          {
            id: "smp_prj_1",
            name: "Weekend Micro-Template Pack",
            category: "Digital Product",
            platform: "Direct",
            priceUsd: 19,
            status: "Live",
            startDate: offsetMonthsIso(-2, 8),
            targetDate: offsetMonthsIso(-1, 10),
            liveDate: offsetMonthsIso(-1, 14),
            notes: "Lightweight productivity templates built on weekends.",
            sales: [
              {
                id: "smp_sal_1",
                purchaseDate: offsetDaysIso(-5),
                platform: "Direct",
                qty: 4,
                amountUsd: 76,
                payoutStatus: "Paid Out",
                payoutDate: offsetDaysIso(-2),
              },
            ],
          },
        ],
        vibeLab: [
          {
            id: "smp_vib_1",
            name: "Pomodoro Ambient Timer",
            type: "Web App",
            stage: "Prototype",
            summary: "Distraction-free evening focus timer with soft sunset palette.",
            milestones: [
              { id: "smp_vbm_1", title: "Session countdown + gentle chime", completed: true },
            ],
            devlog: [
              {
                id: "smp_log_1",
                date: offsetDaysIso(-3),
                stage: "Prototype",
                note: "Tested keyboard shortcuts for start/pause/reset.",
              },
            ],
          },
        ],
        expenses: [
          {
            id: "smp_exp_1",
            date: offsetDaysIso(-7),
            title: "Side Project Domain & Hosting",
            category: "Infrastructure",
            amountUsd: 14,
          },
        ],
      };
    },
  },

  {
    id: "student-academic",
    name: "Student / Academic",
    tagline: "Classes, assignments, research projects, and calm study blocks",
    categories: [
      { id: "cat_classes", name: "Classes", color: "sky" },
      { id: "cat_assignments", name: "Assignments", color: "coral" },
      { id: "cat_projects", name: "Projects", color: "indigo" },
      { id: "cat_personal", name: "Personal", color: "slate" },
    ],
    sprintDefaults: {
      sprintName: "Weekly Study Sprint",
      productsLabel: "Assignments Done",
      productsTarget: 4,
      videosLabel: "Readings Reviewed",
      videosTarget: 5,
      focusLabel: "Study Focus Hours",
      focusTarget: 16,
    },
    quickLinks: [
      { id: "lnk_sa_1", label: "Canvas / LMS", url: "https://canvas.instructure.com", group: "Courses" },
      { id: "lnk_sa_2", label: "Google Scholar", url: "https://scholar.google.com", group: "Research" },
      { id: "lnk_sa_3", label: "Docs", url: "https://docs.google.com", group: "Writing" },
      { id: "lnk_sa_4", label: "Calendar", url: "https://calendar.google.com", group: "Schedule" },
    ],
    buildSample: () => {
      const today = getTodayIso();
      return {
        employmentStatus: "Actively Interviewing",
        monthlyBudgetUsd: 120,
        tasks: [
          {
            id: "smp_tsk_1",
            title: "Finish Data Visualization lab report & upload PDF to LMS",
            category: "Assignments",
            time: "11:00",
            tag: "Priority",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_2",
            title: "Review lecture slides for Cognitive Psychology seminar",
            category: "Classes",
            time: "14:00",
            tag: "Sprint",
            completed: true,
            createdAt: today,
          },
          {
            id: "smp_tsk_3",
            title: "Outline methodology section for semester capstone project",
            category: "Projects",
            time: "16:30",
            tag: "Sprint",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_4",
            title: "Organize flashcards for Friday quiz",
            category: "Classes",
            tag: "Low-Energy",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_5",
            title: "Library walk & coffee break with study group",
            category: "Personal",
            tag: "Low-Energy",
            completed: false,
            createdAt: today,
          },
        ],
        timeBlocks: [
          {
            id: "smp_blk_1",
            title: "Morning Lecture & Active Note-Taking",
            category: "Classes",
            startTime: "09:00",
            endTime: "11:00",
          },
          {
            id: "smp_blk_2",
            title: "Assignment Problem Set (Pomodoro x2)",
            category: "Assignments",
            startTime: "13:00",
            endTime: "15:00",
          },
          {
            id: "smp_blk_3",
            title: "Capstone Research & Literature Citations",
            category: "Projects",
            startTime: "16:00",
            endTime: "17:30",
          },
        ],
        jobs: [
          {
            id: "smp_job_1",
            company: "Horizon Research Lab",
            role: "Summer Research Intern",
            status: "Interview",
            nextDate: offsetDaysIso(4),
            prepNotes: "Prepare 5-minute walkthrough of recent course project.",
            updatedAt: today,
          },
        ],
        career: {
          company: "",
          title: "",
          startDate: "",
          monthlySalaryAmount: 0,
          salaryCurrency: "USD",
        },
        workDeliverables: [],
        careerWins: [],
        sprintValues: {
          productsShipped: 2,
          videosUploaded: 3,
          focusHours: 11,
        },
        contentBank: [
          {
            id: "smp_cnt_1",
            title: "Semester Capstone Literature Review Draft",
            contentType: "Article",
            stage: "Draft",
            channel: "Seminar Paper",
            notes: "Synthesize 8 core journal references.",
            updatedAt: today,
          },
        ],
        brainDump: [
          {
            id: "smp_dmp_1",
            text: "Ask TA during office hours about statistical test choice for Lab 4",
            createdAt: today,
          },
        ],
        wins: [
          {
            id: "smp_win_1",
            text: "Submitted Statistics Assignment 3 two days ahead of deadline",
            date: today,
          },
          {
            id: "smp_win_2",
            text: "Completed all assigned seminar readings before Monday",
            date: offsetDaysIso(-2),
          },
        ],
        projects: [
          {
            id: "smp_prj_1",
            name: "Semester Capstone Study",
            category: "Research",
            platform: "Academic",
            priceUsd: 0,
            status: "Build",
            startDate: offsetMonthsIso(-1, 10),
            targetDate: offsetDaysIso(21),
            notes: "Final presentation and 15-page paper.",
            sales: [],
          },
        ],
        vibeLab: [
          {
            id: "smp_vib_1",
            name: "Spaced Repetition Quiz Sheet",
            type: "Study Tool",
            stage: "Prototype",
            summary: "Simple self-quiz notes for midterm exam preparation.",
            milestones: [
              { id: "smp_vbm_1", title: "Add Chapters 1-4 key concepts", completed: true },
            ],
            devlog: [
              {
                id: "smp_log_1",
                date: offsetDaysIso(-1),
                stage: "Prototype",
                note: "Practiced recall set in 20 minutes with 90% accuracy.",
              },
            ],
          },
        ],
        expenses: [
          {
            id: "smp_exp_1",
            date: offsetDaysIso(-10),
            title: "Course Textbook & Study Guide",
            category: "Education",
            amountUsd: 38,
          },
          {
            id: "smp_exp_2",
            date: offsetDaysIso(-3),
            title: "Campus Print & Binding Credits",
            category: "Supplies",
            amountUsd: 8,
          },
        ],
      };
    },
  },

  {
    id: "personal-minimalist",
    name: "Personal Minimalist",
    tagline: "Calm daily priorities, health habits, home, and simple finances",
    categories: [
      { id: "cat_focus", name: "Focus", color: "sky" },
      { id: "cat_health", name: "Health", color: "teal" },
      { id: "cat_home", name: "Home", color: "amber" },
      { id: "cat_personal", name: "Personal", color: "slate" },
    ],
    sprintDefaults: {
      sprintName: "Calm Weekly Rhythm",
      productsLabel: "Weekly Priorities",
      productsTarget: 3,
      videosLabel: "Workouts / Walks",
      videosTarget: 4,
      focusLabel: "Deep Focus Hours",
      focusTarget: 12,
    },
    quickLinks: [
      { id: "lnk_pm_1", label: "Calendar", url: "https://calendar.google.com", group: "Daily" },
      { id: "lnk_pm_2", label: "Notes", url: "https://keep.google.com", group: "Thoughts" },
      { id: "lnk_pm_3", label: "Banking", url: "https://www.bank.example", group: "Finance" },
      { id: "lnk_pm_4", label: "Reading", url: "https://www.goodreads.com", group: "Books" },
    ],
    buildSample: () => {
      const today = getTodayIso();
      return {
        employmentStatus: "Actively Interviewing",
        monthlyBudgetUsd: 400,
        tasks: [
          {
            id: "smp_tsk_1",
            title: "Complete top 1 meaningful priority before checking messages",
            category: "Focus",
            time: "09:00",
            tag: "Priority",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_2",
            title: "35-minute brisk walk outdoors + hydration check",
            category: "Health",
            time: "12:30",
            tag: "Sprint",
            completed: true,
            createdAt: today,
          },
          {
            id: "smp_tsk_3",
            title: "Tidy desk surface and plan simple groceries for the week",
            category: "Home",
            tag: "Low-Energy",
            completed: false,
            createdAt: today,
          },
          {
            id: "smp_tsk_4",
            title: "Read 20 pages before bed (no screens after 10 PM)",
            category: "Personal",
            tag: "Low-Energy",
            completed: false,
            createdAt: today,
          },
        ],
        timeBlocks: [
          {
            id: "smp_blk_1",
            title: "Morning Calm Focus Session",
            category: "Focus",
            startTime: "09:00",
            endTime: "11:00",
          },
          {
            id: "smp_blk_2",
            title: "Movement, Lunch & Sunlight",
            category: "Health",
            startTime: "12:30",
            endTime: "13:45",
          },
          {
            id: "smp_blk_3",
            title: "Home Reset & Dinner Prep",
            category: "Home",
            startTime: "17:30",
            endTime: "19:00",
          },
        ],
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
        sprintValues: {
          productsShipped: 2,
          videosUploaded: 3,
          focusHours: 8,
        },
        contentBank: [
          {
            id: "smp_cnt_1",
            title: "Monthly Reflection & Reading Notes",
            contentType: "Journal",
            stage: "Draft",
            channel: "Personal",
            notes: "Capture 3 things that gave energy this month.",
            updatedAt: today,
          },
        ],
        brainDump: [
          {
            id: "smp_dmp_1",
            text: "Plan a quiet weekend day trip to the botanical garden",
            createdAt: today,
          },
        ],
        wins: [
          {
            id: "smp_win_1",
            text: "Kept phone out of the bedroom for 5 nights straight",
            date: today,
          },
          {
            id: "smp_win_2",
            text: "Cooked 4 nourishing homemade dinners this week",
            date: offsetDaysIso(-1),
          },
        ],
        projects: [
          {
            id: "smp_prj_1",
            name: "Minimal Home Desk Refresh",
            category: "Personal",
            platform: "Home",
            priceUsd: 0,
            status: "Build",
            startDate: offsetDaysIso(-7),
            targetDate: offsetDaysIso(14),
            notes: "Declutter cables, warm lamp lighting, and one plant.",
            sales: [],
          },
        ],
        vibeLab: [
          {
            id: "smp_vib_1",
            name: "Seasonal Recipe Collection",
            type: "Personal",
            stage: "Concept",
            summary: "Curate 15 quick 20-minute weeknight meals I genuinely enjoy.",
            milestones: [
              { id: "smp_vbm_1", title: "List 5 favorite breakfast bowls", completed: true },
            ],
            devlog: [
              {
                id: "smp_log_1",
                date: offsetDaysIso(-2),
                stage: "Concept",
                note: "Added roasted sweet potato & tahini bowl.",
              },
            ],
          },
        ],
        expenses: [
          {
            id: "smp_exp_1",
            date: offsetDaysIso(-4),
            title: "Weekly Groceries & Fresh Produce",
            category: "Groceries",
            amountUsd: 68,
          },
          {
            id: "smp_exp_2",
            date: offsetDaysIso(-2),
            title: "Paperback Book & Coffee Beans",
            category: "Personal",
            amountUsd: 26,
          },
        ],
      };
    },
  },
];

export function getStarterPresetById(id: string): StarterPreset | undefined {
  return STARTER_PRESETS.find((p) => p.id === id);
}
