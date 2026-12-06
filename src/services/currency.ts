import {
  DisplayCurrency,
  ExchangeRatesState,
  InputCurrency,
} from "@/types/life-os";
import { getTodayIso } from "@/lib/utils";

const RATES_STORAGE_KEY = "life-os-exchange-rates-v1";
const LIVE_RATES_ENDPOINT = "https://open.er-api.com/v6/latest/USD";

export const MAX_ACTIVE_CURRENCIES = 4;

export const DEFAULT_ACTIVE_CURRENCIES: DisplayCurrency[] = [
  "USD",
  "SGD",
  "EUR",
  "IDR",
];

export interface WorldCurrencyOption {
  code: DisplayCurrency;
  name: string;
  symbol: string;
  locale: string;
  zeroDecimal?: boolean;
  defaultRate: number;
}

export const WORLD_CURRENCY_OPTIONS: WorldCurrencyOption[] = [
  {
    code: "USD",
    name: "US Dollar",
    symbol: "$",
    locale: "en-US",
    defaultRate: 1,
  },
  {
    code: "IDR",
    name: "Indonesian Rupiah",
    symbol: "Rp",
    locale: "id-ID",
    zeroDecimal: true,
    defaultRate: 16200,
  },
  {
    code: "SGD",
    name: "Singapore Dollar",
    symbol: "S$",
    locale: "en-SG",
    defaultRate: 1.34,
  },
  {
    code: "EUR",
    name: "Euro",
    symbol: "€",
    locale: "en-IE",
    defaultRate: 0.92,
  },
  {
    code: "GBP",
    name: "British Pound",
    symbol: "£",
    locale: "en-GB",
    defaultRate: 0.79,
  },
  {
    code: "AUD",
    name: "Australian Dollar",
    symbol: "A$",
    locale: "en-AU",
    defaultRate: 1.54,
  },
  {
    code: "MYR",
    name: "Malaysian Ringgit",
    symbol: "RM",
    locale: "ms-MY",
    defaultRate: 4.45,
  },
  {
    code: "JPY",
    name: "Japanese Yen",
    symbol: "¥",
    locale: "ja-JP",
    zeroDecimal: true,
    defaultRate: 152,
  },
  {
    code: "CAD",
    name: "Canadian Dollar",
    symbol: "C$",
    locale: "en-CA",
    defaultRate: 1.4,
  },
  {
    code: "PHP",
    name: "Philippine Peso",
    symbol: "₱",
    locale: "en-PH",
    defaultRate: 58.2,
  },
  {
    code: "THB",
    name: "Thai Baht",
    symbol: "฿",
    locale: "th-TH",
    defaultRate: 34.6,
  },
  {
    code: "KRW",
    name: "South Korean Won",
    symbol: "₩",
    locale: "ko-KR",
    zeroDecimal: true,
    defaultRate: 1400,
  },
  {
    code: "CNY",
    name: "Chinese Yuan",
    symbol: "CN¥",
    locale: "zh-CN",
    defaultRate: 7.25,
  },
  {
    code: "CHF",
    name: "Swiss Franc",
    symbol: "CHF",
    locale: "de-CH",
    defaultRate: 0.88,
  },
];

const WORLD_CURRENCY_MAP: Record<string, WorldCurrencyOption> = Object.fromEntries(
  WORLD_CURRENCY_OPTIONS.map((opt) => [opt.code, opt])
);

export const DEFAULT_RATES: Record<DisplayCurrency, number> = Object.fromEntries(
  WORLD_CURRENCY_OPTIONS.map((opt) => [opt.code, opt.defaultRate])
) as Record<DisplayCurrency, number>;

export function isValidCurrency(value: unknown): value is DisplayCurrency {
  return typeof value === "string" && value in WORLD_CURRENCY_MAP;
}

export function normalizeActiveCurrencies(
  value: unknown,
  legacyHomeCurrency?: unknown
): DisplayCurrency[] {
  if (Array.isArray(value)) {
    const unique: DisplayCurrency[] = [];
    for (const item of value) {
      if (isValidCurrency(item) && !unique.includes(item)) {
        unique.push(item);
        if (unique.length >= MAX_ACTIVE_CURRENCIES) break;
      }
    }
    if (unique.length > 0) return unique;
  }

  if (isValidCurrency(legacyHomeCurrency)) {
    const base: DisplayCurrency[] = ["USD", "SGD", "EUR"];
    if (!base.includes(legacyHomeCurrency)) {
      base.push(legacyHomeCurrency);
    } else {
      base.push("IDR");
    }
    return base.slice(0, MAX_ACTIVE_CURRENCIES);
  }

  return [...DEFAULT_ACTIVE_CURRENCIES];
}

export function isZeroDecimalCurrency(currency: string): boolean {
  return Boolean(WORLD_CURRENCY_MAP[currency]?.zeroDecimal);
}

export function getCurrencySymbol(currency: string): string {
  return WORLD_CURRENCY_MAP[currency]?.symbol ?? currency;
}

export function getRateForCurrency(
  currency: string,
  rates: Record<string, number>
): number {
  const fromRates = rates[currency];
  if (typeof fromRates === "number" && fromRates > 0) return fromRates;
  const fromDefault = DEFAULT_RATES[currency as DisplayCurrency];
  return typeof fromDefault === "number" && fromDefault > 0 ? fromDefault : 1;
}

export function loadCachedRates(
  fallbackIdr = DEFAULT_RATES.IDR
): ExchangeRatesState {
  const defaultRates: Record<string, number> = {
    ...DEFAULT_RATES,
    IDR: fallbackIdr > 0 ? fallbackIdr : DEFAULT_RATES.IDR,
  };
  const defaultState: ExchangeRatesState = {
    base: "USD",
    rates: defaultRates,
    source: "fallback",
  };

  try {
    const raw = localStorage.getItem(RATES_STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<ExchangeRatesState>;
    const r = parsed.rates;
    if (!r || typeof r !== "object") return defaultState;

    const merged: Record<string, number> = { ...defaultRates, USD: 1 };
    for (const key of Object.keys(DEFAULT_RATES)) {
      if (key === "USD") continue;
      const val = r[key];
      if (typeof val === "number" && val > 0) {
        merged[key] = val;
      }
    }

    return {
      base: "USD",
      rates: merged,
      lastUpdatedAt: parsed.lastUpdatedAt,
      fetchedDateKey: parsed.fetchedDateKey,
      source: parsed.source ?? "fallback",
    };
  } catch {
    return defaultState;
  }
}

export function saveCachedRates(state: ExchangeRatesState): void {
  try {
    localStorage.setItem(RATES_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function shouldAutoFetchRates(state: ExchangeRatesState): boolean {
  const today = getTodayIso();
  if (state.source === "manual" && state.fetchedDateKey === today) {
    return false;
  }
  const missingRate = WORLD_CURRENCY_OPTIONS.some(
    (opt) => !(typeof state.rates[opt.code] === "number" && state.rates[opt.code] > 0)
  );
  return (
    state.fetchedDateKey !== today ||
    state.source === "fallback" ||
    missingRate
  );
}

export async function fetchLiveRates(): Promise<{
  ok: boolean;
  state?: ExchangeRatesState;
  error?: string;
}> {
  try {
    const res = await fetch(LIVE_RATES_ENDPOINT);
    if (!res.ok) {
      return { ok: false, error: `Rate service returned HTTP ${res.status}` };
    }
    const json = (await res.json()) as {
      result?: string;
      rates?: Record<string, number>;
    };

    if (!json.rates || typeof json.rates.IDR !== "number") {
      return { ok: false, error: "Unexpected response from rate service." };
    }

    const nextRates: Record<string, number> = { USD: 1 };
    for (const opt of WORLD_CURRENCY_OPTIONS) {
      if (opt.code === "USD") continue;
      const liveVal = json.rates[opt.code];
      const resolved =
        typeof liveVal === "number" && liveVal > 0 ? liveVal : opt.defaultRate;
      nextRates[opt.code] = opt.zeroDecimal
        ? Math.round(resolved)
        : Number(resolved.toFixed(4));
    }

    const nextState: ExchangeRatesState = {
      base: "USD",
      rates: nextRates,
      lastUpdatedAt: new Date().toISOString(),
      fetchedDateKey: getTodayIso(),
      source: "live",
    };

    saveCachedRates(nextState);
    return { ok: true, state: nextState };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Offline. Using cached rates.",
    };
  }
}

export function convertFromUsd(
  usdAmount: number,
  currency: DisplayCurrency,
  rates: Record<string, number>
): number {
  return usdAmount * getRateForCurrency(currency, rates);
}

export function convertToUsd(
  amount: number,
  inputCurrency: InputCurrency,
  rates: Record<string, number>
): number {
  if (inputCurrency === "USD") return amount;
  return amount / getRateForCurrency(inputCurrency, rates);
}

export function convertAnyToUsd(
  amount: number,
  currency: DisplayCurrency,
  rates: Record<string, number>
): number {
  if (currency === "USD") return amount;
  return amount / getRateForCurrency(currency, rates);
}

export function formatCurrency(
  amount: number,
  currency: DisplayCurrency,
  options?: { compact?: boolean }
): string {
  const compact = options?.compact ?? false;
  const zeroDec = isZeroDecimalCurrency(currency);
  const symbol = getCurrencySymbol(currency);

  if (zeroDec) {
    if (compact) {
      const abs = Math.abs(amount);
      const sign = amount < 0 ? "-" : "";
      if (abs >= 1_000_000) {
        return `${sign}${symbol}${(abs / 1_000_000).toFixed(1)}M`;
      }
      if (abs >= 1_000) {
        return `${sign}${symbol}${Math.round(abs / 1_000)}k`;
      }
      return `${sign}${symbol}${Math.round(abs)}`;
    }
    const locale = WORLD_CURRENCY_MAP[currency]?.locale ?? "en-US";
    const formattedNumber = new Intl.NumberFormat(locale, {
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
    const sign = amount < 0 ? "-" : "";
    const absDigits = formattedNumber.replace("-", "");
    return `${sign}${symbol}${absDigits}`;
  }

  const locale = WORLD_CURRENCY_MAP[currency]?.locale ?? "en-US";

  if (compact) {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? "-" : "";
    if (abs >= 1_000_000) {
      return `${sign}${symbol}${(abs / 1_000_000).toFixed(1)}M`;
    }
    if (abs >= 1_000) {
      return `${sign}${symbol}${(abs / 1_000).toFixed(1)}k`;
    }
    const hasFraction = Math.abs(amount - Math.round(amount)) > 0.05;
    return `${sign}${symbol}${abs.toFixed(hasFraction ? 1 : 0)}`;
  }

  const hasFraction = Math.abs(amount - Math.round(amount)) > 0.005;
  const formattedNumber = new Intl.NumberFormat(locale, {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));
  const sign = amount < 0 ? "-" : "";
  return `${sign}${symbol}${currency === "CHF" ? " " : ""}${formattedNumber}`;
}

export function formatFromUsd(
  usdAmount: number,
  displayCurrency: DisplayCurrency,
  rates: Record<string, number>,
  options?: { compact?: boolean }
): string {
  const converted = convertFromUsd(usdAmount, displayCurrency, rates);
  return formatCurrency(converted, displayCurrency, options);
}

export function getSecondaryCurrency(
  displayCurrency: DisplayCurrency,
  activeCurrencies: DisplayCurrency[] = DEFAULT_ACTIVE_CURRENCIES
): DisplayCurrency {
  if (displayCurrency !== "USD" && activeCurrencies.includes("USD")) {
    return "USD";
  }
  const other = activeCurrencies.find((c) => c !== displayCurrency);
  if (other) return other;
  return displayCurrency === "USD" ? "IDR" : "USD";
}
