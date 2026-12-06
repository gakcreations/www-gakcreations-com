/**
 * Collector preferences: the unit sizes are shown in and the currency prices
 * are shown in. The shop itself charges in US dollars, so every other currency
 * is a rounded guide figure, never the amount charged.
 */
export type Unit = "in" | "cm";
export type Currency = "USD" | "EUR" | "GBP";
export type CollectorPreferences = { unit: Unit; currency: Currency };

export const UNITS: readonly Unit[] = ["in", "cm"];
export const CURRENCIES: readonly Currency[] = ["USD", "EUR", "GBP"];
export const DEFAULT_PREFERENCES: CollectorPreferences = { unit: "in", currency: "USD" };
export const PREFERENCES_STORAGE_KEY = "gak-collector-preferences";

/** US dollar to guide-currency rates (European Central Bank reference, 4 Dec 2026). */
export const USD_RATES: Record<Currency, number> = { USD: 1, EUR: 0.926, GBP: 0.772 };
const SYMBOLS: Record<Currency, string> = { USD: "$", EUR: "€", GBP: "£" };
export const CURRENCY_NAMES: Record<Currency, string> = {
  USD: "US dollars",
  EUR: "euros",
  GBP: "pounds sterling",
};

const UK_ZONES = new Set([
  "Europe/London",
  "Europe/Belfast",
  "Europe/Jersey",
  "Europe/Guernsey",
  "Europe/Isle_of_Man",
]);
const EUROPE_ZONES_OUTSIDE_EUROPE_PREFIX = new Set([
  "Atlantic/Canary",
  "Atlantic/Madeira",
  "Atlantic/Azores",
  "Africa/Ceuta",
]);

/**
 * First-visit guess from the browser's time zone and languages. The time zone
 * wins because many visitors outside the US browse with an en-US browser.
 */
export function detectCollectorPreferences(input: {
  timeZone?: string | undefined;
  languages?: readonly string[] | undefined;
}): CollectorPreferences {
  const zone = input.timeZone ?? "";
  const language = (input.languages?.[0] ?? "").toLowerCase();
  if (UK_ZONES.has(zone)) return { unit: "cm", currency: "GBP" };
  if (zone.startsWith("America/")) return { unit: "in", currency: "USD" };
  if (zone.startsWith("Europe/") || EUROPE_ZONES_OUTSIDE_EUROPE_PREFIX.has(zone)) {
    return { unit: "cm", currency: "EUR" };
  }
  if (language === "en-gb") return { unit: "cm", currency: "GBP" };
  if (language === "en-us") return { unit: "in", currency: "USD" };
  // Rest of the world: metric sizes, and the currency the shop charges in.
  return { unit: "cm", currency: "USD" };
}

/** Validates a saved value; anything unrecognised returns null. */
export function parseStoredPreferences(raw: string | null): CollectorPreferences | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const { unit, currency } = value as { unit?: unknown; currency?: unknown };
    const u = UNITS.find((x) => x === unit);
    const c = CURRENCIES.find((x) => x === currency);
    return u && c ? { unit: u, currency: c } : null;
  } catch {
    return null;
  }
}

/**
 * Inches to a clean centimetre figure: snaps to the nearest 5 cm when that is
 * within 2% of the true size (16 in → 40 cm, 12 in → 30 cm), otherwise the
 * nearest whole centimetre (11 in → 28 cm).
 */
export function inchesToCleanCm(inches: number): number {
  const cm = inches * 2.54;
  const nearestFive = Math.round(cm / 5) * 5;
  return nearestFive > 0 && Math.abs(cm - nearestFive) <= cm * 0.02 ? nearestFive : Math.round(cm);
}

const trimNumber = (n: number) => String(Math.round(n * 10) / 10);

/** "12 × 16 in" or "30 × 40 cm" from a width and height in inches. */
export function formatDimensions(widthIn: number, heightIn: number, unit: Unit): string {
  return unit === "cm"
    ? `${inchesToCleanCm(widthIn)} × ${inchesToCleanCm(heightIn)} cm`
    : `${trimNumber(widthIn)} × ${trimNumber(heightIn)} in`;
}

/**
 * Formats a shop-listing size such as "12″ × 16″" in the chosen unit. Labels
 * that are not width × height in inches ("11oz") are returned unchanged.
 */
export function formatSizeLabel(size: string, unit: Unit): string {
  const match = /^\s*(\d+(?:\.\d+)?)\s*[″"]\s*[×x]\s*(\d+(?:\.\d+)?)\s*[″"]\s*$/.exec(size);
  if (!match) return size;
  return formatDimensions(Number(match[1]), Number(match[2]), unit);
}

/**
 * A whole-number gallery price with no cents. US dollars round up to the next
 * dollar; euros and pounds are converted and rounded up to the next 5, so a
 * "From" figure never promises less than the shop charges ($30 → €30 → £25).
 */
export function formatGalleryPrice(usdPrice: number, currency: Currency): string {
  const converted = usdPrice * USD_RATES[currency];
  const step = currency === "USD" ? 1 : 5;
  // Guard against float noise such as 30.000000001 rounding up a whole step.
  const amount = Math.ceil(Math.round(converted * 100) / 100 / step) * step;
  return `${SYMBOLS[currency]}${amount.toLocaleString("en-US")}`;
}

/** "From $60" in US dollars, "From ≈ €60" as a guide figure in other currencies. */
export function formatFromGalleryPrice(
  work: { price?: string | undefined; priceCurrency?: string | undefined },
  currency: Currency,
): string | null {
  const usd = Number(work.price);
  if (!work.price || work.priceCurrency !== "USD" || !Number.isFinite(usd) || usd <= 0) return null;
  const price = formatGalleryPrice(usd, currency);
  return currency === "USD" ? `From ${price}` : `From ≈ ${price}`;
}
