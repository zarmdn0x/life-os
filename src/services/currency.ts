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

// Curated popular quick-pick codes shown below the currency search bar (12 = clean 3x4 or 4x3 grid)
export const POPULAR_CURRENCY_CODES: DisplayCurrency[] = [
  "USD",
  "EUR",
  "GBP",
  "SGD",
  "IDR",
  "JPY",
  "AUD",
  "CAD",
  "INR",
  "VND",
  "BRL",
  "CNY",
];

const POPULAR_RANK: Record<string, number> = Object.fromEntries(
  POPULAR_CURRENCY_CODES.map((code, idx) => [code, idx])
);

// Approximate offline USD fallback rates covering the 160+ world currencies
// returned by open.er-api.com/v6/latest/USD; overwritten automatically by live rates.
export const DEFAULT_RATES: Record<string, number> = {
  USD: 1,
  AED: 3.6725,
  AFN: 70.5,
  ALL: 92.5,
  AMD: 392,
  ANG: 1.79,
  AOA: 912,
  ARS: 1050,
  AUD: 1.54,
  AWG: 1.79,
  AZN: 1.7,
  BAM: 1.8,
  BBD: 2,
  BDT: 121.5,
  BGN: 1.8,
  BHD: 0.376,
  BIF: 2950,
  BMD: 1,
  BND: 1.34,
  BOB: 6.91,
  BRL: 5.75,
  BSD: 1,
  BTN: 86.5,
  BWP: 13.7,
  BYN: 3.27,
  BZD: 2,
  CAD: 1.4,
  CDF: 2850,
  CHF: 0.88,
  CLP: 950,
  CNY: 7.25,
  COP: 4150,
  CRC: 505,
  CUP: 24,
  CVE: 101.5,
  CZK: 23.2,
  DJF: 177.72,
  DKK: 6.88,
  DOP: 61.5,
  DZD: 134,
  EGP: 50.5,
  ERN: 15,
  ETB: 128,
  EUR: 0.92,
  FJD: 2.28,
  FKP: 0.79,
  FOK: 6.88,
  GBP: 0.79,
  GEL: 2.78,
  GGP: 0.79,
  GHS: 15.2,
  GIP: 0.79,
  GMD: 71.5,
  GNF: 8620,
  GTQ: 7.72,
  GYD: 209,
  HKD: 7.78,
  HNL: 25.4,
  HRK: 6.93,
  HTG: 131,
  HUF: 370,
  IDR: 16200,
  ILS: 3.62,
  IMP: 0.79,
  INR: 86.5,
  IQD: 1310,
  IRR: 42000,
  ISK: 138,
  JEP: 0.79,
  JMD: 157,
  JOD: 0.709,
  JPY: 152,
  KES: 129,
  KGS: 87.4,
  KHR: 4020,
  KID: 1.54,
  KMF: 453,
  KRW: 1400,
  KWD: 0.308,
  KYD: 0.833,
  KZT: 505,
  LAK: 21700,
  LBP: 89500,
  LKR: 296,
  LRD: 199,
  LSL: 18.4,
  LYD: 4.88,
  MAD: 9.85,
  MDL: 18.3,
  MGA: 4650,
  MKD: 56.8,
  MMK: 2100,
  MNT: 3440,
  MOP: 8.01,
  MRU: 39.8,
  MUR: 46.2,
  MVR: 15.4,
  MWK: 1735,
  MXN: 20.2,
  MYR: 4.45,
  MZN: 63.9,
  NAD: 18.4,
  NGN: 1540,
  NIO: 36.8,
  NOK: 10.8,
  NPR: 138.4,
  NZD: 1.72,
  OMR: 0.3845,
  PAB: 1,
  PEN: 3.68,
  PGK: 4.02,
  PHP: 58.2,
  PKR: 279,
  PLN: 3.92,
  PYG: 7900,
  QAR: 3.64,
  RON: 4.58,
  RSD: 108,
  RUB: 90,
  RWF: 1400,
  SAR: 3.75,
  SBD: 8.45,
  SCR: 14.3,
  SDG: 601,
  SEK: 10.4,
  SGD: 1.34,
  SHP: 0.79,
  SLE: 22.8,
  SOS: 571,
  SRD: 35.5,
  SSP: 4300,
  STN: 22.6,
  SYP: 13000,
  SZL: 18.4,
  THB: 34.6,
  TJS: 10.9,
  TMT: 3.5,
  TND: 3.14,
  TOP: 2.38,
  TRY: 36.4,
  TTD: 6.78,
  TVD: 1.54,
  TWD: 32.8,
  TZS: 2620,
  UAH: 41.5,
  UGX: 3670,
  UYU: 42.5,
  UZS: 12900,
  VES: 64,
  VND: 25450,
  VUV: 122,
  WST: 2.78,
  XAF: 604,
  XCD: 2.7,
  XCG: 1.79,
  XDR: 0.755,
  XOF: 604,
  XPF: 110,
  YER: 247,
  ZAR: 18.4,
  ZMW: 28.2,
  ZWG: 26.5,
};

// Human-readable name overrides for non-ISO or newly introduced codes from open.er-api.com
const CURRENCY_NAME_FALLBACKS: Record<string, string> = {
  FOK: "Faroese Króna",
  GGP: "Guernsey Pound",
  IMP: "Manx Pound",
  JEP: "Jersey Pound",
  KID: "Kiribati Dollar",
  TVD: "Tuvaluan Dollar",
  SLE: "Sierra Leonean Leone",
  XCG: "Caribbean Guilder",
  ZWG: "Zimbabwe Gold",
  CLF: "Chilean Unit of Account",
  XDR: "Special Drawing Rights",
};

// Locales where native currency symbol is cleaner and unambiguous (e.g. Rp, RM, ฿)
const PREFERRED_FORMAT_LOCALES: Record<string, string> = {
  IDR: "id-ID",
  MYR: "ms-MY",
  THB: "th-TH",
};

// Currencies commonly treated as zero-decimal even if older ICU tables report 2
const KNOWN_ZERO_DECIMAL = new Set([
  "BIF",
  "CLP",
  "COP",
  "DJF",
  "GNF",
  "HUF",
  "IDR",
  "IRR",
  "ISK",
  "JPY",
  "KMF",
  "KRW",
  "LAK",
  "LBP",
  "MGA",
  "MMK",
  "PYG",
  "RWF",
  "SYP",
  "UGX",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
]);

export interface WorldCurrencyOption {
  code: DisplayCurrency;
  name: string;
  symbol: string;
  rate: number;
  isPopular: boolean;
}

const ISO_CURRENCY_RE = /^[A-Z]{3}$/;

let cachedDisplayNames: Intl.DisplayNames | null | undefined;
function getDisplayNamesInstance(): Intl.DisplayNames | null {
  if (cachedDisplayNames !== undefined) return cachedDisplayNames;
  try {
    cachedDisplayNames =
      typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
        ? new Intl.DisplayNames(["en"], { type: "currency" })
        : null;
  } catch {
    cachedDisplayNames = null;
  }
  return cachedDisplayNames;
}

const currencyNameCache = new Map<string, string>();
const currencySymbolCache = new Map<string, string>();
const zeroDecimalCache = new Map<string, boolean>();
const formatterCache = new Map<string, Intl.NumberFormat>();

export function normalizeCurrencyCode(value: unknown): DisplayCurrency | null {
  if (typeof value !== "string") return null;
  const clean = value.trim().toUpperCase();
  return ISO_CURRENCY_RE.test(clean) ? clean : null;
}

export function isValidCurrency(value: unknown): value is DisplayCurrency {
  return typeof value === "string" && ISO_CURRENCY_RE.test(value);
}

export function getCurrencyName(currency: string): string {
  const code = normalizeCurrencyCode(currency) ?? currency.toUpperCase();
  const cached = currencyNameCache.get(code);
  if (cached) return cached;

  let resolved = CURRENCY_NAME_FALLBACKS[code];
  if (!resolved) {
    try {
      const dn = getDisplayNamesInstance();
      const intlName = dn?.of(code);
      if (intlName && intlName !== code) {
        resolved = intlName;
      }
    } catch {
      // ignore unsupported currency codes
    }
  }
  const finalName = resolved || code;
  currencyNameCache.set(code, finalName);
  return finalName;
}

export function isZeroDecimalCurrency(currency: string): boolean {
  const code = normalizeCurrencyCode(currency) ?? "USD";
  const cached = zeroDecimalCache.get(code);
  if (cached !== undefined) return cached;

  let result = KNOWN_ZERO_DECIMAL.has(code);
  if (!result) {
    try {
      const resolved = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: code,
      }).resolvedOptions();
      result = (resolved.maximumFractionDigits ?? 2) === 0;
    } catch {
      result = false;
    }
  }
  zeroDecimalCache.set(code, result);
  return result;
}

export function getCurrencySymbol(currency: string): string {
  const code = normalizeCurrencyCode(currency) ?? "USD";
  const cached = currencySymbolCache.get(code);
  if (cached) return cached;

  let symbol = code;
  try {
    const locale = PREFERRED_FORMAT_LOCALES[code] ?? "en-US";
    const parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      currencyDisplay: "symbol",
    }).formatToParts(0);
    const extracted = parts.find((p) => p.type === "currency")?.value?.trim();
    if (extracted) {
      symbol = extracted;
    }
  } catch {
    symbol = code;
  }

  currencySymbolCache.set(code, symbol);
  return symbol;
}

export function formatCurrencyOptionLabel(currency: string): string {
  const code = normalizeCurrencyCode(currency) ?? currency;
  const symbol = getCurrencySymbol(code);
  return symbol && symbol !== code ? `${code} (${symbol})` : code;
}

export function getAvailableCurrencies(
  rates: Record<string, number>
): WorldCurrencyOption[] {
  const codes = new Set<string>([
    ...Object.keys(DEFAULT_RATES),
    ...Object.keys(rates),
  ]);

  const list: WorldCurrencyOption[] = [];
  for (const rawCode of codes) {
    const code = normalizeCurrencyCode(rawCode);
    if (!code) continue;
    const rate = getRateForCurrency(code, rates);
    list.push({
      code,
      name: getCurrencyName(code),
      symbol: getCurrencySymbol(code),
      rate,
      isPopular: code in POPULAR_RANK,
    });
  }

  list.sort((a, b) => {
    const aPop = POPULAR_RANK[a.code];
    const bPop = POPULAR_RANK[b.code];
    if (aPop !== undefined && bPop !== undefined) return aPop - bPop;
    if (aPop !== undefined) return -1;
    if (bPop !== undefined) return 1;
    return a.code.localeCompare(b.code);
  });

  return list;
}

export const WORLD_CURRENCY_OPTIONS: WorldCurrencyOption[] =
  POPULAR_CURRENCY_CODES.map((code) => ({
    code,
    name: getCurrencyName(code),
    symbol: getCurrencySymbol(code),
    rate: DEFAULT_RATES[code] ?? 1,
    isPopular: true,
  }));

export function normalizeActiveCurrencies(
  value: unknown,
  legacyHomeCurrency?: unknown
): DisplayCurrency[] {
  if (Array.isArray(value)) {
    const unique: DisplayCurrency[] = [];
    for (const item of value) {
      const code = normalizeCurrencyCode(item);
      if (code && !unique.includes(code)) {
        unique.push(code);
        if (unique.length >= MAX_ACTIVE_CURRENCIES) break;
      }
    }
    if (unique.length > 0) return unique;
  }

  const legacyCode = normalizeCurrencyCode(legacyHomeCurrency);
  if (legacyCode) {
    const base: DisplayCurrency[] = ["USD", "SGD", "EUR"];
    if (!base.includes(legacyCode)) {
      base.push(legacyCode);
    } else {
      base.push("IDR");
    }
    return base.slice(0, MAX_ACTIVE_CURRENCIES);
  }

  return [...DEFAULT_ACTIVE_CURRENCIES];
}

export function getRateForCurrency(
  currency: string,
  rates: Record<string, number>
): number {
  const code = normalizeCurrencyCode(currency) ?? currency;
  const fromRates = rates[code];
  if (typeof fromRates === "number" && Number.isFinite(fromRates) && fromRates > 0) {
    return fromRates;
  }
  const fromDefault = DEFAULT_RATES[code];
  return typeof fromDefault === "number" && fromDefault > 0 ? fromDefault : 1;
}

function roundExchangeRate(code: string, rate: number): number {
  if (code === "USD") return 1;
  if (isZeroDecimalCurrency(code) && rate >= 10) {
    return Math.round(rate);
  }
  if (rate < 0.01) {
    return Number(rate.toFixed(6));
  }
  return Number(rate.toFixed(4));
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
    let validCachedCount = 0;

    for (const [rawKey, val] of Object.entries(r)) {
      const key = normalizeCurrencyCode(rawKey);
      if (!key) continue;
      if (typeof val === "number" && Number.isFinite(val) && val > 0) {
        validCachedCount += 1;
        if (key !== "USD") {
          merged[key] = val;
        }
      }
    }

    // If upgrading from legacy v1.2 cache (< 100 live currencies), trigger a fresh live fetch
    const isLegacySubset =
      parsed.source === "live" && validCachedCount < 100;

    return {
      base: "USD",
      rates: merged,
      lastUpdatedAt: parsed.lastUpdatedAt,
      fetchedDateKey: isLegacySubset ? undefined : parsed.fetchedDateKey,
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
  const hasFullRateCatalog = Object.keys(state.rates).length >= 100;
  return (
    state.fetchedDateKey !== today ||
    state.source === "fallback" ||
    !hasFullRateCatalog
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

    if (!json.rates || typeof json.rates !== "object" || Object.keys(json.rates).length < 10) {
      return { ok: false, error: "Unexpected response from rate service." };
    }

    const nextRates: Record<string, number> = { ...DEFAULT_RATES, USD: 1 };
    for (const [rawCode, liveVal] of Object.entries(json.rates)) {
      const code = normalizeCurrencyCode(rawCode);
      if (!code || code === "USD") continue;
      if (typeof liveVal === "number" && Number.isFinite(liveVal) && liveVal > 0) {
        nextRates[code] = roundExchangeRate(code, liveVal);
      }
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
  const code = normalizeCurrencyCode(inputCurrency) ?? "USD";
  if (code === "USD") return amount;
  return amount / getRateForCurrency(code, rates);
}

export function convertAnyToUsd(
  amount: number,
  currency: DisplayCurrency,
  rates: Record<string, number>
): number {
  const code = normalizeCurrencyCode(currency) ?? "USD";
  if (code === "USD") return amount;
  return amount / getRateForCurrency(code, rates);
}

function getCachedFormatter(
  cacheKey: string,
  locale: string,
  options: Intl.NumberFormatOptions
): Intl.NumberFormat {
  let nf = formatterCache.get(cacheKey);
  if (!nf) {
    nf = new Intl.NumberFormat(locale, options);
    formatterCache.set(cacheKey, nf);
  }
  return nf;
}

export function formatCurrency(
  amount: number,
  currency: DisplayCurrency,
  options?: { compact?: boolean }
): string {
  const code = normalizeCurrencyCode(currency) ?? "USD";
  const compact = options?.compact ?? false;
  const zeroDec = isZeroDecimalCurrency(code);
  const safeAmount = Number.isFinite(amount)
    ? Object.is(amount, -0) || Math.abs(amount) < 1e-9
      ? 0
      : amount
    : 0;

  try {
    if (compact) {
      const value = zeroDec ? Math.round(safeAmount) : safeAmount;
      const nf = getCachedFormatter(`compact:${code}`, "en-US", {
        style: "currency",
        currency: code,
        currencyDisplay: "symbol",
        notation: "compact",
        maximumFractionDigits: 1,
      });
      return nf.format(value);
    }

    const locale = PREFERRED_FORMAT_LOCALES[code] ?? "en-US";
    if (zeroDec) {
      const nf = getCachedFormatter(`zero:${locale}:${code}`, locale, {
        style: "currency",
        currency: code,
        currencyDisplay: "symbol",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      });
      return nf.format(Math.round(safeAmount));
    }

    const hasFraction = Math.abs(safeAmount - Math.round(safeAmount)) > 0.005;
    const key = hasFraction
      ? `frac:${locale}:${code}`
      : `whole:${locale}:${code}`;
    const nf = getCachedFormatter(key, locale, {
      style: "currency",
      currency: code,
      currencyDisplay: "symbol",
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    });
    return nf.format(safeAmount);
  } catch {
    // Graceful fallback if an exotic currency code is unsupported by the runtime's ICU data
    const num = new Intl.NumberFormat("en-US", {
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? 1 : zeroDec ? 0 : 2,
    }).format(zeroDec ? Math.round(safeAmount) : safeAmount);
    return `${code} ${num}`;
  }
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
